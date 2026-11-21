import os
import re
import json
import uuid
import pandas as pd
from typing import Tuple, Dict, Any, Optional
from fastapi import UploadFile, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.dataset import Dataset
from app.models.user import User
from app.services.profiling_service import DataProfilingService

class DataIngestionService:
    @staticmethod
    def sanitize_table_name(filename: str) -> str:
        base = os.path.splitext(filename)[0]
        # Replace non-alphanumeric with underscore
        clean = re.sub(r"[^a-zA-Z0-9_]", "_", base).lower()
        # Ensure starts with letter
        if clean and clean[0].isdigit():
            clean = "tbl_" + clean
        unique_suffix = uuid.uuid4().hex[:6]
        return f"{clean}_{unique_suffix}"

    @classmethod
    def load_dataframe_from_file(cls, file_path: str, file_type: str) -> pd.DataFrame:
        try:
            if file_type == "csv":
                try:
                    df = pd.read_csv(file_path, encoding="utf-8")
                except UnicodeDecodeError:
                    df = pd.read_csv(file_path, encoding="latin1")
            elif file_type in ["xlsx", "xls"]:
                df = pd.read_excel(file_path)
            elif file_type == "json":
                try:
                    df = pd.read_json(file_path)
                except ValueError:
                    # In case of line-delimited json
                    df = pd.read_json(file_path, lines=True)
            else:
                raise ValueError(f"Unsupported file format: {file_type}")
            return df
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read dataset file: {str(e)}")

    @classmethod
    async def process_file_upload(
        cls,
        file: UploadFile,
        db: Session,
        current_user: User,
        custom_name: Optional[str] = None,
        custom_description: Optional[str] = None
    ) -> Dataset:
        # Validate extension (robust to with/without leading dot)
        _, ext = os.path.splitext(file.filename)
        clean_ext = ext.lstrip(".").lower()
        allowed = [e.lstrip(".").lower() for e in settings.ALLOWED_EXTENSIONS]
        if clean_ext not in allowed:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{ext}'. Allowed: {allowed}"
            )

        # Generate unique storage filename
        file_id = str(uuid.uuid4())
        stored_filename = f"{file_id}.{clean_ext}"
        saved_file_path = os.path.join(settings.UPLOAD_DIR, stored_filename)

        # Save file to disk
        contents = await file.read()
        file_size = len(contents)
        if file_size > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB."
            )

        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        with open(saved_file_path, "wb") as f:
            f.write(contents)

        file_type_cleaned = clean_ext
        table_name = cls.sanitize_table_name(file.filename)

        # Initial Dataset DB Record
        dataset_name = custom_name or file.filename
        dataset = Dataset(
            name=dataset_name,
            description=custom_description or f"Uploaded dataset: {file.filename}",
            file_path=saved_file_path,
            file_type=file_type_cleaned,
            file_size_bytes=file_size,
            table_name=table_name,
            status="profiling",
            organization_id=current_user.organization_id,
            created_by_id=current_user.id
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)

        # Read DataFrame and Profile
        try:
            df = cls.load_dataframe_from_file(saved_file_path, file_type_cleaned)
            dataset.row_count = len(df)
            dataset.column_count = len(df.columns)

            # Generate intelligent profiling
            report = DataProfilingService.profile_dataframe(df, dataset.id)
            dataset.quality_score = report.overall_quality_score
            dataset.profiling_summary = report.model_dump_json()
            
            # Simple schema metadata
            schema_info = [
                {"name": col.name, "type": col.data_type, "semantic_type": col.semantic_type}
                for col in report.columns
            ]
            dataset.schema_metadata = json.dumps(schema_info)
            dataset.cleaning_recommendations = json.dumps([r.model_dump() for r in report.recommendations])
            dataset.status = "ready"
        except Exception as e:
            dataset.status = "error"
            dataset.error_message = str(e)

        db.commit()
        db.refresh(dataset)
        return dataset

    @classmethod
    def connect_external_database(
        cls,
        db_type: str,
        host: str,
        port: int,
        database_name: str,
        username: str,
        password: str,
        query_or_table: str,
        name: str,
        description: Optional[str],
        db: Session,
        current_user: User
    ) -> Dataset:
        """
        Connects to PostgreSQL/MySQL, pulls data into a parquet/csv cache,
        registers dataset and profiles it.
        """
        table_name = cls.sanitize_table_name(name)
        file_id = str(uuid.uuid4())
        saved_file_path = os.path.join(settings.UPLOAD_DIR, f"{file_id}.csv")

        # For production, we can connect using sqlalchemy
        driver = "postgresql+psycopg2" if db_type == "postgresql" else "mysql+pymysql"
        connection_url = f"{driver}://{username}:{password}@{host}:{port}/{database_name}"
        
        try:
            # Query the remote database
            query = query_or_table if query_or_table.strip().upper().startswith("SELECT") else f"SELECT * FROM {query_or_table} LIMIT 50000"
            df = pd.read_sql(query, connection_url)
            df.to_csv(saved_file_path, index=False)
            file_size = os.path.getsize(saved_file_path)

            dataset = Dataset(
                name=name,
                description=description or f"Imported from {db_type} ({host}:{database_name})",
                file_path=saved_file_path,
                file_type="csv",
                file_size_bytes=file_size,
                table_name=table_name,
                row_count=len(df),
                column_count=len(df.columns),
                status="profiling",
                organization_id=current_user.organization_id,
                created_by_id=current_user.id
            )
            db.add(dataset)
            db.commit()
            db.refresh(dataset)

            report = DataProfilingService.profile_dataframe(df, dataset.id)
            dataset.quality_score = report.overall_quality_score
            dataset.profiling_summary = report.model_dump_json()
            dataset.schema_metadata = json.dumps([
                {"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type}
                for c in report.columns
            ])
            dataset.cleaning_recommendations = json.dumps([r.model_dump() for r in report.recommendations])
            dataset.status = "ready"
            db.commit()
            db.refresh(dataset)
            return dataset
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Database connection failed: {str(e)}")

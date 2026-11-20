import json
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.dataset import Dataset
from app.schemas.dataset import DatasetOut, DatasetPreviewResponse, DatabaseConnectRequest
from app.api.deps import get_current_user, get_authorized_dataset, require_role
from app.services.ingestion_service import DataIngestionService

router = APIRouter(prefix="/datasets", tags=["Dataset Ingestion & Management"])

@router.post("/upload", response_model=DatasetOut)
async def upload_dataset(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value, UserRole.ANALYST.value])),
    db: Session = Depends(get_db)
):
    dataset = await DataIngestionService.process_file_upload(
        file=file,
        db=db,
        current_user=current_user,
        custom_name=name,
        custom_description=description
    )
    return dataset

@router.post("/connect-database", response_model=DatasetOut)
def connect_database(
    payload: DatabaseConnectRequest,
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value, UserRole.ANALYST.value])),
    db: Session = Depends(get_db)
):
    dataset = DataIngestionService.connect_external_database(
        db_type=payload.db_type,
        host=payload.host,
        port=payload.port,
        database_name=payload.database_name,
        username=payload.username,
        password=payload.password,
        query_or_table=payload.query_or_table,
        name=payload.name,
        description=payload.description,
        db=db,
        current_user=current_user
    )
    return dataset

@router.get("/", response_model=List[DatasetOut])
def list_datasets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    datasets = db.query(Dataset).filter(Dataset.organization_id == current_user.organization_id).all()
    return datasets

@router.get("/{dataset_id}", response_model=DatasetOut)
def get_dataset(
    dataset: Dataset = Depends(get_authorized_dataset)
):
    return dataset

@router.get("/{dataset_id}/preview", response_model=DatasetPreviewResponse)
def preview_dataset(
    dataset: Dataset = Depends(get_authorized_dataset)
):
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    sample_df = df.head(50)
    
    # Clean NaN values for JSON serialization
    sample_rows = sample_df.replace({float("nan"): None}).to_dict(orient="records")
    
    schema_info = []
    if dataset.schema_metadata:
        schema_info = json.loads(dataset.schema_metadata)
    else:
        schema_info = [{"name": c, "type": str(df[c].dtype), "semantic_type": "text"} for c in df.columns]

    return DatasetPreviewResponse(
        dataset_id=dataset.id,
        name=dataset.name,
        table_name=dataset.table_name,
        row_count=dataset.row_count,
        column_count=dataset.column_count,
        columns=df.columns.tolist(),
        sample_rows=sample_rows,
        schema_info=schema_info
    )

@router.delete("/{dataset_id}")
def delete_dataset(
    dataset: Dataset = Depends(get_authorized_dataset),
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db)
):
    db.delete(dataset)
    db.commit()
    return {"message": "Dataset deleted successfully."}

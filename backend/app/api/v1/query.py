import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.dataset import Dataset
from app.schemas.query import SafeQueryRequest, SafeQueryResponse, TableSchemaResponse
from app.api.deps import get_authorized_dataset
from app.services.sql_engine import sql_engine
from app.services.ingestion_service import DataIngestionService

router = APIRouter(prefix="/query", tags=["Safe SQL Engine"])

@router.post("/execute", response_model=SafeQueryResponse)
def execute_query(
    payload: SafeQueryRequest,
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    try:
        res = sql_engine.execute_safe_query(
            query=payload.query,
            table_name=dataset.table_name,
            file_path=dataset.file_path,
            file_type=dataset.file_type,
            limit=payload.limit or 500
        )
        return SafeQueryResponse(
            dataset_id=dataset.id,
            query=payload.query,
            columns=res["columns"],
            rows=res["rows"],
            row_count=res["row_count"],
            execution_time_ms=res["execution_time_ms"],
            is_truncated=res["is_truncated"]
        )
    except PermissionError as pe:
        raise HTTPException(status_code=403, detail=str(pe))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{dataset_id}/schema", response_model=TableSchemaResponse)
def get_table_schema(
    dataset: Dataset = Depends(get_authorized_dataset)
):
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    cols = [{"name": c, "type": str(df[c].dtype)} for c in df.columns]
    return TableSchemaResponse(
        table_name=dataset.table_name,
        columns=cols,
        row_count=len(df)
    )

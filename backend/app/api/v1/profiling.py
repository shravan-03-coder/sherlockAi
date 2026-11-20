import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.dataset import Dataset
from app.schemas.profiling import ProfilingReport
from app.api.deps import get_authorized_dataset
from app.services.ingestion_service import DataIngestionService
from app.services.profiling_service import DataProfilingService

router = APIRouter(prefix="/profiling", tags=["Intelligent Data Profiling"])

@router.get("/{dataset_id}", response_model=ProfilingReport)
def get_dataset_profiling(
    dataset: Dataset = Depends(get_authorized_dataset),
    db: Session = Depends(get_db)
):
    # If summary already cached in dataset
    if dataset.profiling_summary:
        try:
            report_dict = json.loads(dataset.profiling_summary)
            return ProfilingReport(**report_dict)
        except Exception:
            pass

    # If not yet profiled or needs refresh, run profiling
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    report = DataProfilingService.profile_dataframe(df, dataset.id)
    
    dataset.quality_score = report.overall_quality_score
    dataset.profiling_summary = report.model_dump_json()
    dataset.cleaning_recommendations = json.dumps([r.model_dump() for r in report.recommendations])
    dataset.schema_metadata = json.dumps([
        {"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type}
        for c in report.columns
    ])
    db.commit()
    db.refresh(dataset)
    
    return report

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.dataset import Dataset
from app.api.deps import get_authorized_dataset
from app.services.analytics_service import AnalyticsEngine
from app.services.ingestion_service import DataIngestionService

router = APIRouter(prefix="/analytics", tags=["Analytics Engine"])

class StatsRequest(BaseModel):
    dataset_id: str
    columns: Optional[List[str]] = None

class ForecastRequest(BaseModel):
    dataset_id: str
    time_column: str
    value_column: str
    horizon_periods: Optional[int] = 6

class AnomalyRequest(BaseModel):
    dataset_id: str
    features: Optional[List[str]] = None
    contamination: Optional[float] = 0.05

class ClusterRequest(BaseModel):
    dataset_id: str
    features: Optional[List[str]] = None
    n_clusters: Optional[int] = 3

@router.post("/descriptive-stats")
def get_descriptive_stats(payload: StatsRequest, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    return AnalyticsEngine.descriptive_statistics(df, payload.columns)

@router.post("/trend-forecast")
def get_trend_forecast(payload: ForecastRequest, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    res = AnalyticsEngine.forecast_trend(df, payload.time_column, payload.value_column, payload.horizon_periods)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.post("/anomalies")
def get_anomalies(payload: AnomalyRequest, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    res = AnalyticsEngine.detect_anomalies(df, payload.features, payload.contamination)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.post("/clustering")
def get_clustering(payload: ClusterRequest, db: Session = Depends(get_db)):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    res = AnalyticsEngine.cluster_segmentation(df, payload.features, payload.n_clusters)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

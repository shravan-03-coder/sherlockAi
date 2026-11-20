from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class ColumnProfile(BaseModel):
    name: str
    data_type: str
    semantic_type: str  # numeric, categorical, datetime, text, identifier, boolean
    total_count: int
    null_count: int
    null_percentage: float
    unique_count: int
    unique_percentage: float
    sample_values: List[Any]
    
    # Numeric specific
    mean: Optional[float] = None
    std: Optional[float] = None
    min: Optional[float] = None
    p25: Optional[float] = None
    median: Optional[float] = None
    p75: Optional[float] = None
    max: Optional[float] = None
    outlier_count: Optional[int] = None
    outlier_percentage: Optional[float] = None
    
    # Categorical specific
    top_categories: Optional[List[Dict[str, Any]]] = None

class DataQualityMetric(BaseModel):
    name: str
    score: float
    status: str  # good, warning, critical
    details: str

class CleaningRecommendation(BaseModel):
    id: str
    column: Optional[str] = None
    issue_type: str  # missing_values, duplicate_rows, extreme_outliers, low_variance, type_mismatch
    severity: str  # high, medium, low
    description: str
    recommended_action: str
    impact: str

class ProfilingReport(BaseModel):
    dataset_id: str
    row_count: int
    column_count: int
    duplicate_rows_count: int
    duplicate_rows_percentage: float
    overall_quality_score: float
    quality_grade: str  # A, B, C, D, F
    quality_metrics: List[DataQualityMetric]
    columns: List[ColumnProfile]
    correlations: Optional[List[Dict[str, Any]]] = None
    recommendations: List[CleaningRecommendation]

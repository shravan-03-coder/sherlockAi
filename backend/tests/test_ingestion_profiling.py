import pytest
import os
from app.services.ingestion_service import DataIngestionService
from app.services.profiling_service import DataProfilingService
from app.core.config import settings

def test_dataframe_ingestion_and_profiling():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_file, "csv")
    assert len(df) == 30
    assert "revenue" in df.columns
    assert "profit" in df.columns

    report = DataProfilingService.profile_dataframe(df, "ds_sales_test")
    assert report.row_count == 30
    assert report.column_count == 15
    assert report.overall_quality_score > 70.0
    assert report.quality_grade in ["A", "B", "C"]
    assert len(report.quality_metrics) == 4
    assert len(report.columns) == 15
    
    # Check revenue column profile
    rev_col = next((c for c in report.columns if c.name == "revenue"), None)
    assert rev_col is not None
    assert rev_col.mean > 0
    assert rev_col.max >= rev_col.min
    assert rev_col.semantic_type == "numeric"

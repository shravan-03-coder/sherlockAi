import pytest
import os
import pandas as pd
from app.services.analytics_service import AnalyticsEngine
from app.services.ingestion_service import DataIngestionService
from app.core.config import settings

def test_descriptive_statistics():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_file, "csv")
    
    stats = AnalyticsEngine.descriptive_statistics(df, ["revenue", "profit"])
    assert "revenue" in stats
    assert "profit" in stats
    assert stats["revenue"]["mean"] > 0
    assert stats["profit"]["min"] <= stats["profit"]["max"]

def test_anomaly_detection():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_file, "csv")
    
    res = AnalyticsEngine.detect_anomalies(df, ["revenue", "profit", "quantity"], contamination=0.1)
    assert "anomaly_count" in res
    assert res["anomaly_count"] >= 1
    assert "sample_anomalies" in res

def test_trend_forecasting():
    sales_file = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_file, "csv")
    
    forecast = AnalyticsEngine.forecast_trend(df, "order_date", "revenue", horizon_periods=3)
    assert "history" in forecast
    assert "forecast" in forecast
    assert len(forecast["forecast"]) == 3
    assert "model_metrics" in forecast

def test_clustering_segmentation():
    churn_file = os.path.join(settings.SAMPLE_DATA_DIR, "saas_customer_churn.csv")
    df = DataIngestionService.load_dataframe_from_file(churn_file, "csv")
    
    clusters = AnalyticsEngine.cluster_segmentation(df, ["monthly_charges", "active_users", "feature_usage_score"], n_clusters=3)
    assert clusters["n_clusters"] == 3
    assert len(clusters["clusters"]) == 3
    assert "silhouette_score" in clusters

import pytest
import os
import json
from app.models.dataset import Dataset
from app.models.user import User

def test_api_datasets_and_preview(client):
    # Login as seeded admin
    login_res = client.post(
        "/api/v1/auth/login",
        data={"username": "admin@sherlock.ai", "password": "SherlockAdmin2026!"}
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # List datasets
    ds_res = client.get("/api/v1/datasets/", headers=headers)
    assert ds_res.status_code == 200
    datasets = ds_res.json()
    assert len(datasets) >= 1
    
    first_ds = datasets[0]
    ds_id = first_ds["id"]

    # Preview dataset
    prev_res = client.get(f"/api/v1/datasets/{ds_id}/preview", headers=headers)
    assert prev_res.status_code == 200
    prev_data = prev_res.json()
    assert len(prev_data["columns"]) > 0
    assert len(prev_data["sample_rows"]) > 0

    # Profiling report
    prof_res = client.get(f"/api/v1/profiling/{ds_id}", headers=headers)
    assert prof_res.status_code == 200
    prof_data = prof_res.json()
    assert prof_data["overall_quality_score"] > 50.0
    assert len(prof_data["quality_metrics"]) == 4

def test_api_investigation_and_reporting(client):
    login_res = client.post(
        "/api/v1/auth/login",
        data={"username": "admin@sherlock.ai", "password": "SherlockAdmin2026!"}
    )
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get first dataset
    ds_res = client.get("/api/v1/datasets/", headers=headers)
    first_ds = ds_res.json()[0]
    ds_id = first_ds["id"]

    # Run AI Investigation
    inv_payload = {
        "dataset_id": ds_id,
        "question": "Which products generate the highest profit?"
    }
    inv_res = client.post("/api/v1/investigations/", json=inv_payload, headers=headers)
    assert inv_res.status_code == 200
    inv_data = inv_res.json()
    assert "conversation_id" in inv_data
    assert len(inv_data["steps"]) == 7  # All 7 LangGraph agents executed
    assert inv_data["evidence"]["confidence_score"] > 0.8
    assert inv_data["evidence"]["sql_query"] is not None

    conv_id = inv_data["conversation_id"]

    # Generate Report
    rep_payload = {
        "dataset_id": ds_id,
        "conversation_id": conv_id,
        "title": "Quarterly Product Profitability Audit",
        "description": "Executive report analyzing high margin product lines"
    }
    rep_res = client.post("/api/v1/reports/generate", json=rep_payload, headers=headers)
    assert rep_res.status_code == 200
    rep_data = rep_res.json()
    assert rep_data["pdf_url"] is not None
    assert rep_data["excel_url"] is not None
    rep_id = rep_data["id"]

    # Test PDF download endpoint
    pdf_res = client.get(f"/api/v1/reports/{rep_id}/download-pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"

    # Test Excel download endpoint
    excel_res = client.get(f"/api/v1/reports/{rep_id}/download-excel", headers=headers)
    assert excel_res.status_code == 200

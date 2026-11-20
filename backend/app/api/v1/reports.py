import os
import json
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.dataset import Dataset
from app.models.conversation import Conversation, Message
from app.models.report import Report
from app.schemas.report import ReportCreate, ReportOut
from app.api.deps import get_current_user
from app.services.report_service import ReportGenerationService
from app.services.ingestion_service import DataIngestionService

router = APIRouter(prefix="/reports", tags=["Business Report Generation"])

@router.post("/generate", response_model=ReportOut)
def generate_report(
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    # Retrieve context from conversation if available
    findings = []
    recommendations = []
    exec_summary = "Comprehensive business performance evaluation conducted by SHERLOCK AI."
    sample_rows = []

    if payload.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == payload.conversation_id).first()
        if conv:
            last_assistant_msg = db.query(Message).filter(
                Message.conversation_id == conv.id,
                Message.role == "assistant"
            ).order_by(Message.created_at.desc()).first()

            if last_assistant_msg:
                exec_summary = last_assistant_msg.content
                if last_assistant_msg.query_result:
                    sample_rows = json.loads(last_assistant_msg.query_result)

    # If no findings from conversation, pull from dataset profiling
    if not findings and dataset.cleaning_recommendations:
        recs = json.loads(dataset.cleaning_recommendations)
        recommendations = [
            {
                "title": r.get("issue_type", "Quality Check").replace("_", " ").title(),
                "action": r.get("recommended_action", "Review data fields"),
                "expected_impact": r.get("impact", "High accuracy"),
                "priority": "Immediate" if r.get("severity") == "high" else "Near-Term"
            }
            for r in recs[:5]
        ]

    if not findings:
        findings = [
            {
                "title": "Dataset Volume & Ingestion Integrity",
                "description": f"Verified {dataset.row_count} total records across {dataset.column_count} dimensions.",
                "evidence_metrics": {"rows": dataset.row_count, "columns": dataset.column_count},
                "severity": "positive"
            },
            {
                "title": "Data Quality Health Index",
                "description": f"Automated quality score computed at {dataset.quality_score}/100.",
                "evidence_metrics": {"quality_score": dataset.quality_score},
                "severity": "positive" if dataset.quality_score >= 80 else "warning"
            }
        ]

    if not recommendations:
        recommendations = [
            {
                "title": "Metric Optimization",
                "action": "Focus marketing and operational expenditure on highest-margin product lines.",
                "expected_impact": "12-15% margin expansion",
                "priority": "immediate"
            },
            {
                "title": "Continuous Pipeline Monitoring",
                "action": "Integrate automated anomaly alerts for sudden volume dips.",
                "expected_impact": "Early fraud and churn detection",
                "priority": "near_term"
            }
        ]

    # Load underlying sample records if empty
    if not sample_rows:
        df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
        sample_rows = df.head(20).replace({float("nan"): None}).to_dict(orient="records")

    report_id = str(uuid.uuid4())

    # Generate PDF
    pdf_path = ReportGenerationService.generate_pdf_report(
        report_id=report_id,
        title=payload.title,
        executive_summary=exec_summary,
        findings=findings,
        recommendations=recommendations,
        dataset_name=dataset.name,
        sample_rows=sample_rows
    )

    # Generate Excel
    excel_path = ReportGenerationService.generate_excel_report(
        report_id=report_id,
        title=payload.title,
        executive_summary=exec_summary,
        findings=findings,
        recommendations=recommendations,
        sample_rows=sample_rows
    )

    report = Report(
        id=report_id,
        title=payload.title,
        description=payload.description or f"Analysis report for {dataset.name}",
        dataset_id=dataset.id,
        conversation_id=payload.conversation_id,
        executive_summary=exec_summary,
        findings_json=json.dumps(findings),
        recommendations_json=json.dumps(recommendations),
        pdf_path=pdf_path,
        excel_path=excel_path,
        created_by_id=current_user.id
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return ReportOut(
        id=report.id,
        title=report.title,
        description=report.description,
        dataset_id=report.dataset_id,
        conversation_id=report.conversation_id,
        executive_summary=report.executive_summary,
        findings=findings,
        recommendations=recommendations,
        pdf_url=f"/api/v1/reports/{report.id}/download-pdf",
        excel_url=f"/api/v1/reports/{report.id}/download-excel",
        created_at=report.created_at
    )

@router.get("/", response_model=List[ReportOut])
def list_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reports = db.query(Report).filter(Report.created_by_id == current_user.id).order_by(Report.created_at.desc()).all()
    res = []
    for r in reports:
        findings = json.loads(r.findings_json) if r.findings_json else []
        recs = json.loads(r.recommendations_json) if r.recommendations_json else []
        res.append(ReportOut(
            id=r.id,
            title=r.title,
            description=r.description,
            dataset_id=r.dataset_id,
            conversation_id=r.conversation_id,
            executive_summary=r.executive_summary,
            findings=findings,
            recommendations=recs,
            pdf_url=f"/api/v1/reports/{r.id}/download-pdf",
            excel_url=f"/api/v1/reports/{r.id}/download-excel",
            created_at=r.created_at
        ))
    return res

@router.get("/{report_id}/download-pdf")
def download_pdf(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report or not report.pdf_path or not os.path.exists(report.pdf_path):
        raise HTTPException(status_code=404, detail="PDF report file not found.")
    return FileResponse(
        path=report.pdf_path,
        media_type="application/pdf",
        filename=f"Sherlock_Report_{report.title.replace(' ', '_')}.pdf"
    )

@router.get("/{report_id}/download-excel")
def download_excel(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report or not report.excel_path or not os.path.exists(report.excel_path):
        raise HTTPException(status_code=404, detail="Excel report file not found.")
    return FileResponse(
        path=report.excel_path,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=f"Sherlock_Report_{report.title.replace(' ', '_')}.xlsx"
    )

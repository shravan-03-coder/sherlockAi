from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime

class FindingItem(BaseModel):
    title: str
    description: str
    evidence_metrics: Dict[str, Any]
    severity: str  # positive, neutral, warning, critical

class RecommendationItem(BaseModel):
    title: str
    action: str
    expected_impact: str
    priority: str  # immediate, near_term, strategic

class ReportCreate(BaseModel):
    dataset_id: str
    conversation_id: Optional[str] = None
    title: str
    description: Optional[str] = None

class ReportOut(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    dataset_id: str
    conversation_id: Optional[str] = None
    executive_summary: str
    findings: List[FindingItem]
    recommendations: List[RecommendationItem]
    methodology_notes: Optional[str] = None
    pdf_url: Optional[str] = None
    excel_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class ChartConfig(BaseModel):
    chart_type: str  # line, bar, pie, scatter, area, heatmap
    title: str
    x_axis: str
    y_axis: str
    series_name: Optional[str] = None
    data: List[Dict[str, Any]]

class AgentStep(BaseModel):
    agent_name: str
    action: str
    status: str  # thinking, executing, completed, failed
    details: Optional[str] = None
    output: Optional[Any] = None

class EvidenceCard(BaseModel):
    summary: str
    supporting_calculations: List[Dict[str, Any]]
    sql_query: Optional[str] = None
    query_results_sample: Optional[List[Dict[str, Any]]] = None
    chart_config: Optional[ChartConfig] = None
    dataset_references: List[str]
    assumptions: List[str]
    limitations: List[str]
    confidence_score: float  # 0.0 to 1.0

class InvestigationRequest(BaseModel):
    dataset_id: str
    question: str
    conversation_id: Optional[str] = None

class InvestigationResponse(BaseModel):
    conversation_id: str
    message_id: str
    question: str
    evidence: EvidenceCard
    steps: List[AgentStep]
    full_answer: str

from typing import TypedDict, List, Dict, Any, Optional

class AgentInvestigationState(TypedDict):
    question: str
    table_name: str
    file_path: str
    file_type: str
    schema_info: List[Dict[str, Any]]
    column_names: List[str]
    steps: List[Dict[str, Any]]
    sql_query: Optional[str]
    query_result: Optional[Dict[str, Any]]
    stats_result: Optional[Dict[str, Any]]
    ml_result: Optional[Dict[str, Any]]
    findings: List[str]
    evidence_card: Optional[Dict[str, Any]]
    chart_config: Optional[Dict[str, Any]]
    final_answer: str
    confidence_score: float
    assumptions: List[str]
    limitations: List[str]
    provider_label: str
    error: Optional[str]

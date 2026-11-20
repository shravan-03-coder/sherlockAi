from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class SafeQueryRequest(BaseModel):
    dataset_id: str
    query: str
    limit: Optional[int] = 500

class SafeQueryResponse(BaseModel):
    dataset_id: str
    query: str
    columns: List[str]
    rows: List[Dict[str, Any]]
    row_count: int
    execution_time_ms: float
    is_truncated: bool
    error: Optional[str] = None

class TableSchemaResponse(BaseModel):
    table_name: str
    columns: List[Dict[str, str]]
    row_count: int

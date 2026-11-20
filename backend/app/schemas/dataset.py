from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from datetime import datetime

class DatasetBase(BaseModel):
    name: str
    description: Optional[str] = None

class DatasetCreate(DatasetBase):
    pass

class DatabaseConnectRequest(BaseModel):
    name: str
    description: Optional[str] = None
    db_type: str  # postgresql, mysql
    host: str
    port: int
    database_name: str
    username: str
    password: str
    query_or_table: str  # table name or custom SELECT query

class DatasetOut(DatasetBase):
    id: str
    file_type: str
    file_size_bytes: int
    row_count: int
    column_count: int
    table_name: str
    status: str
    error_message: Optional[str] = None
    quality_score: float
    is_sample: bool
    organization_id: str
    workspace_id: Optional[str] = None
    created_by_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class DatasetPreviewResponse(BaseModel):
    dataset_id: str
    name: str
    table_name: str
    row_count: int
    column_count: int
    columns: List[str]
    sample_rows: List[Dict[str, Any]]
    schema_info: List[Dict[str, str]]  # name, type, null_count

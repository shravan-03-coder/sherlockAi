import os
from pathlib import Path
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    PROJECT_NAME: str = "SHERLOCK AI - Autonomous Enterprise Data Detective"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security & Auth
    SECRET_KEY: str = "sherlock-super-secret-production-grade-encryption-key-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database
    DATABASE_URL: str = f"sqlite:///{BASE_DIR}/sherlock.db"
    
    # Storage
    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    SAMPLE_DATA_DIR: str = str(BASE_DIR / "sample_data")
    MAX_UPLOAD_SIZE_MB: int = 50
    ALLOWED_EXTENSIONS: List[str] = ["csv", "xlsx", "xls", "json"]
    
    @field_validator("ALLOWED_EXTENSIONS", mode="before")
    @classmethod
    def normalize_allowed_extensions(cls, v):
        if isinstance(v, str):
            try:
                import json
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return [str(e).strip().lstrip(".").lower() for e in parsed if str(e).strip()]
            except Exception:
                return [e.strip().lstrip(".").lower() for e in v.split(",") if e.strip()]
        if isinstance(v, (list, tuple, set)):
            return [str(e).strip().lstrip(".").lower() for e in v if str(e).strip()]
        return v
    
    @field_validator("SAMPLE_DATA_DIR", mode="before")
    @classmethod
    def resolve_sample_data_dir(cls, v):
        if v and os.path.exists(str(v)) and any(os.scandir(str(v))):
            return str(v)
        return str(BASE_DIR / "sample_data")

    # Query Sandbox Limits
    MAX_QUERY_ROWS: int = 50000
    QUERY_TIMEOUT_SECONDS: int = 15
    
    # LLM Settings & Mock Provider
    LLM_PROVIDER: str = "mock"  # "mock", "openai", "anthropic", "gemini"
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    
    # CORS
    CORS_ORIGINS: List[str] = ["*"]
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.SAMPLE_DATA_DIR, exist_ok=True)

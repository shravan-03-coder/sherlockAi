from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from app.core.config import settings
from app.models.user import User, UserRole
from app.api.deps import require_role

router = APIRouter(prefix="/settings", tags=["System Settings & AI Configuration"])

class SettingsUpdateRequest(BaseModel):
    llm_provider: Optional[str] = None  # mock, openai, gemini
    openai_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None

@router.get("/config")
def get_system_config():
    return {
        "project_name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "llm_provider": settings.LLM_PROVIDER,
        "is_mock": settings.LLM_PROVIDER.lower() == "mock",
        "has_openai_key": bool(settings.OPENAI_API_KEY),
        "has_gemini_key": bool(settings.GEMINI_API_KEY),
        "max_query_rows": settings.MAX_QUERY_ROWS,
        "query_timeout_seconds": settings.QUERY_TIMEOUT_SECONDS,
        "max_upload_size_mb": settings.MAX_UPLOAD_SIZE_MB,
        "allowed_extensions": settings.ALLOWED_EXTENSIONS
    }

@router.post("/config")
def update_system_config(
    payload: SettingsUpdateRequest,
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value]))
):
    if payload.llm_provider:
        settings.LLM_PROVIDER = payload.llm_provider.lower()
    if payload.openai_api_key is not None:
        settings.OPENAI_API_KEY = payload.openai_api_key
    if payload.gemini_api_key is not None:
        settings.GEMINI_API_KEY = payload.gemini_api_key

    return {
        "status": "updated",
        "llm_provider": settings.LLM_PROVIDER,
        "is_mock": settings.LLM_PROVIDER == "mock"
    }

from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.organizations import router as org_router
from app.api.v1.datasets import router as dataset_router
from app.api.v1.profiling import router as profiling_router
from app.api.v1.query import router as query_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.investigations import router as investigations_router
from app.api.v1.reports import router as reports_router
from app.api.v1.settings import router as settings_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(org_router)
api_router.include_router(dataset_router)
api_router.include_router(profiling_router)
api_router.include_router(query_router)
api_router.include_router(analytics_router)
api_router.include_router(investigations_router)
api_router.include_router(reports_router)
api_router.include_router(settings_router)

import os
import json
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.security import hash_password
from app.models.organization import Organization, Workspace
from app.models.user import User, UserRole
from app.models.dataset import Dataset
from app.api.v1 import api_router
from app.services.profiling_service import DataProfilingService
from app.services.ingestion_service import DataIngestionService

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s"
)
logger = logging.getLogger("sherlock-ai")

_db_initialized = False

def init_db_and_seed():
    """Initializes tables and seeds demo org, user, and real sample datasets once."""
    global _db_initialized
    if _db_initialized:
        return
    _db_initialized = True

    Base.metadata.create_all(bind=engine)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    db = SessionLocal()
    try:
        # Check if default organization exists
        org = db.query(Organization).filter(Organization.slug == "sherlock-corp").first()
        if not org:
            logger.info("Seeding default enterprise organization...")
            org = Organization(name="Sherlock Enterprise Analytics", slug="sherlock-corp")
            db.add(org)
            db.commit()
            db.refresh(org)

            # Create default workspace
            workspace = Workspace(name="Global Production Workspace", description="Core analytics environment", organization_id=org.id)
            db.add(workspace)
            db.commit()
            db.refresh(workspace)

            # Seed default admin user
            admin_user = User(
                email="admin@sherlock.ai",
                hashed_password=hash_password("SherlockAdmin2026!"),
                full_name="Sherlock Chief Analyst",
                role=UserRole.OWNER.value,
                is_active=True,
                is_superuser=True,
                organization_id=org.id
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)

            # Seed real datasets
            sample_files = [
                ("Enterprise B2B Sales & Margins", "Historical multi-region sales, revenue, cost and margins", "enterprise_sales.csv", "csv"),
                ("SaaS Customer Churn & Usage", "Subscription usage, duration, support tickets and churn metrics", "saas_customer_churn.csv", "csv"),
                ("High-Risk Financial Transactions", "Multi-currency financial transactions with anomaly indicators", "financial_transactions.json", "json")
            ]

            for name, desc, filename, ftype in sample_files:
                sample_path = os.path.join(settings.SAMPLE_DATA_DIR, filename)
                if os.path.exists(sample_path):
                    # Copy to uploads
                    dest_path = os.path.join(settings.UPLOAD_DIR, filename)
                    with open(sample_path, "rb") as sf, open(dest_path, "wb") as df_file:
                        df_file.write(sf.read())

                    df = DataIngestionService.load_dataframe_from_file(dest_path, ftype)
                    table_name = DataIngestionService.sanitize_table_name(filename)
                    
                    dataset = Dataset(
                        name=name,
                        description=desc,
                        file_path=dest_path,
                        file_type=ftype,
                        file_size_bytes=os.path.getsize(dest_path),
                        row_count=len(df),
                        column_count=len(df.columns),
                        table_name=table_name,
                        status="ready",
                        is_sample=True,
                        organization_id=org.id,
                        workspace_id=workspace.id,
                        created_by_id=admin_user.id
                    )
                    db.add(dataset)
                    db.commit()
                    db.refresh(dataset)

                    # Profile dataset
                    report = DataProfilingService.profile_dataframe(df, dataset.id)
                    dataset.quality_score = report.overall_quality_score
                    dataset.profiling_summary = report.model_dump_json()
                    dataset.schema_metadata = json.dumps([
                        {"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type}
                        for c in report.columns
                    ])
                    dataset.cleaning_recommendations = json.dumps([r.model_dump() for r in report.recommendations])
                    db.commit()
                    logger.info(f"Seeded real dataset '{name}' ({len(df)} rows, Quality: {report.overall_quality_score})")

    except Exception as e:
        logger.error(f"Error during db initialization and seeding: {str(e)}")
        db.rollback()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db_and_seed()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Autonomous Enterprise Data Detective - Multi-Agent Analytics Platform",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please contact the administrator."}
    )

# Include API Router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "sherlock-ai-backend",
        "version": settings.VERSION,
        "llm_provider": settings.LLM_PROVIDER,
        "is_mock": settings.LLM_PROVIDER.lower() == "mock"
    }

# Pure HTML, CSS, and Vanilla JS Frontend static serving
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend"))
css_dir = os.path.join(frontend_dir, "css")
js_dir = os.path.join(frontend_dir, "js")

if os.path.exists(css_dir):
    app.mount("/css", StaticFiles(directory=css_dir), name="css")
if os.path.exists(js_dir):
    app.mount("/js", StaticFiles(directory=js_dir), name="js")

@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    if full_path.startswith("api/") or full_path.startswith("docs") or full_path.startswith("openapi.json"):
        return JSONResponse(status_code=404, content={"detail": "Not found"})
    target_file = os.path.abspath(os.path.join(frontend_dir, full_path))
    if full_path and os.path.commonpath([frontend_dir, target_file]) == frontend_dir and os.path.isfile(target_file):
        return FileResponse(target_file)
    index_file = os.path.join(frontend_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return JSONResponse(status_code=404, content={"detail": "Frontend index.html not found."})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

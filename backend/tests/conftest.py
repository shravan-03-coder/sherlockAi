import pytest
import os
import sys
import json

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base, get_db
from app.core.config import settings
from app.main import app

TEST_DB_URL = "sqlite:///./test_sherlock.db"
test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    
    from app.core.security import hash_password
    from app.models.organization import Organization, Workspace
    from app.models.user import User, UserRole
    from app.models.dataset import Dataset
    from app.services.ingestion_service import DataIngestionService
    from app.services.profiling_service import DataProfilingService

    db = TestingSessionLocal()
    org = Organization(name="Sherlock Enterprise Analytics", slug="sherlock-corp")
    db.add(org)
    db.commit()
    db.refresh(org)

    workspace = Workspace(name="Global Production Workspace", description="Core analytics environment", organization_id=org.id)
    db.add(workspace)
    db.commit()
    db.refresh(workspace)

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

    sales_path = os.path.join(settings.SAMPLE_DATA_DIR, "enterprise_sales.csv")
    df = DataIngestionService.load_dataframe_from_file(sales_path, "csv")
    table_name = "test_sales_tbl"
    report = DataProfilingService.profile_dataframe(df, "seed_sales")

    dataset = Dataset(
        name="Enterprise B2B Sales & Margins",
        description="Historical multi-region sales, revenue, cost and margins",
        file_path=sales_path,
        file_type="csv",
        file_size_bytes=os.path.getsize(sales_path),
        row_count=len(df),
        column_count=len(df.columns),
        table_name=table_name,
        status="ready",
        is_sample=True,
        quality_score=report.overall_quality_score,
        profiling_summary=report.model_dump_json(),
        schema_metadata=json.dumps([{"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type} for c in report.columns]),
        cleaning_recommendations=json.dumps([r.model_dump() for r in report.recommendations]),
        organization_id=org.id,
        workspace_id=workspace.id,
        created_by_id=admin_user.id
    )
    db.add(dataset)
    db.commit()
    db.close()

    yield

    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists("./test_sherlock.db"):
        try:
            os.remove("./test_sherlock.db")
        except Exception:
            pass

@pytest.fixture(scope="module")
def client():
    c = TestClient(app)
    yield c

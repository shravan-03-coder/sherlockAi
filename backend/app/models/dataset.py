import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    file_path = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # csv, xlsx, json, postgresql, mysql
    file_size_bytes = Column(Integer, default=0)
    row_count = Column(Integer, default=0)
    column_count = Column(Integer, default=0)
    table_name = Column(String, nullable=False, unique=True, index=True)
    
    # Status: pending, profiling, ready, error
    status = Column(String, default="pending", nullable=False)
    error_message = Column(Text, nullable=True)
    
    # Profiling & Quality summary
    quality_score = Column(Float, default=0.0)
    schema_metadata = Column(Text, nullable=True)  # JSON string of column names, data types, nulls
    profiling_summary = Column(Text, nullable=True)  # JSON string of full profile metrics
    cleaning_recommendations = Column(Text, nullable=True)  # JSON string of actionable cleaning tips
    
    is_sample = Column(Boolean, default=False)
    
    organization_id = Column(String, ForeignKey("organizations.id"), nullable=False)
    workspace_id = Column(String, ForeignKey("workspaces.id"), nullable=True)
    created_by_id = Column(String, ForeignKey("users.id"), nullable=False)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    organization = relationship("Organization", back_populates="datasets")
    workspace = relationship("Workspace", back_populates="datasets")
    creator = relationship("User", back_populates="datasets")
    conversations = relationship("Conversation", back_populates="dataset", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="dataset", cascade="all, delete-orphan")

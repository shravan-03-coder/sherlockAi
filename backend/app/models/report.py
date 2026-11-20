import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Report(Base):
    __tablename__ = "reports"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    dataset_id = Column(String, ForeignKey("datasets.id"), nullable=False)
    conversation_id = Column(String, ForeignKey("conversations.id"), nullable=True)
    
    executive_summary = Column(Text, nullable=False)
    findings_json = Column(Text, nullable=False)  # JSON list of findings & evidence
    recommendations_json = Column(Text, nullable=False)  # JSON list of actionable recommendations
    methodology_notes = Column(Text, nullable=True)
    
    pdf_path = Column(String, nullable=True)
    excel_path = Column(String, nullable=True)
    
    created_by_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    dataset = relationship("Dataset", back_populates="reports")
    creator = relationship("User")

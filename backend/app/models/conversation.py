import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False, default="New Investigation")
    dataset_id = Column(String, ForeignKey("datasets.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    organization_id = Column(String, ForeignKey("organizations.id"), nullable=False)
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    dataset = relationship("Dataset", back_populates="conversations")
    user = relationship("User", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at")

class Message(Base):
    __tablename__ = "messages"

    id = Column(String, primary_key=True, default=generate_uuid)
    conversation_id = Column(String, ForeignKey("conversations.id"), nullable=False)
    role = Column(String, nullable=False)  # user, assistant, agent
    sender_agent = Column(String, nullable=True)  # supervisor, data_understanding, sql, stats, ml, investigation, viz, reporting
    content = Column(Text, nullable=False)
    
    # Evidence & analytical payload
    reasoning_steps = Column(Text, nullable=True)  # JSON list of agent steps taken
    sql_query = Column(Text, nullable=True)  # SQL query executed
    query_result = Column(Text, nullable=True)  # JSON sample of query result
    chart_config = Column(Text, nullable=True)  # JSON specification of chart (type, x, y, data)
    confidence_score = Column(Float, nullable=True)
    assumptions = Column(Text, nullable=True)  # JSON list
    limitations = Column(Text, nullable=True)  # JSON list
    
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    conversation = relationship("Conversation", back_populates="messages")

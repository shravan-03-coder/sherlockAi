import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.dataset import Dataset
from app.models.conversation import Conversation, Message
from app.schemas.agent import (
    InvestigationRequest,
    InvestigationResponse,
    EvidenceCard,
    AgentStep
)
from app.api.deps import get_current_user, get_authorized_dataset
from app.services.agents.workflow import investigation_workflow
from app.services.ingestion_service import DataIngestionService

router = APIRouter(prefix="/investigations", tags=["Multi-Agent AI Investigations"])

@router.post("/", response_model=InvestigationResponse)
def run_investigation(
    payload: InvestigationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dataset = db.query(Dataset).filter(Dataset.id == payload.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    # 1. Resolve or create conversation
    conversation = None
    if payload.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == payload.conversation_id,
            Conversation.organization_id == current_user.organization_id
        ).first()
    
    if not conversation:
        title = payload.question[:50] + ("..." if len(payload.question) > 50 else "")
        conversation = Conversation(
            title=title,
            dataset_id=dataset.id,
            user_id=current_user.id,
            organization_id=current_user.organization_id
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    # 2. Record user message
    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.question
    )
    db.add(user_msg)
    db.commit()

    # 3. Prepare initial state for LangGraph
    schema_info = []
    if dataset.schema_metadata:
        schema_info = json.loads(dataset.schema_metadata)
    else:
        df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
        schema_info = [{"name": c, "type": str(df[c].dtype), "semantic_type": "text"} for c in df.columns]

    initial_state = {
        "question": payload.question,
        "table_name": dataset.table_name,
        "file_path": dataset.file_path,
        "file_type": dataset.file_type,
        "schema_info": schema_info,
        "column_names": [c["name"] for c in schema_info],
        "steps": [],
        "sql_query": None,
        "query_result": None,
        "stats_result": None,
        "ml_result": None,
        "findings": [],
        "evidence_card": None,
        "chart_config": None,
        "final_answer": "",
        "confidence_score": 0.0,
        "assumptions": [],
        "limitations": [],
        "provider_label": "",
        "error": None
    }

    # 4. Invoke LangGraph workflow
    final_state = investigation_workflow.invoke(initial_state)

    # 5. Persist assistant message in database
    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        sender_agent="reporting_agent",
        content=final_state["final_answer"],
        reasoning_steps=json.dumps(final_state["steps"]),
        sql_query=final_state.get("sql_query"),
        query_result=json.dumps(final_state.get("query_result", {}).get("rows", [])[:20]),
        chart_config=json.dumps(final_state.get("chart_config")) if final_state.get("chart_config") else None,
        confidence_score=final_state.get("confidence_score"),
        assumptions=json.dumps(final_state.get("assumptions")),
        limitations=json.dumps(final_state.get("limitations"))
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    evidence_dict = final_state["evidence_card"]
    parsed_evidence = EvidenceCard(**evidence_dict)
    steps_out = [AgentStep(**s) for s in final_state["steps"]]

    return InvestigationResponse(
        conversation_id=conversation.id,
        message_id=assistant_msg.id,
        question=payload.question,
        evidence=parsed_evidence,
        steps=steps_out,
        full_answer=final_state["final_answer"]
    )

@router.get("/conversations")
def list_conversations(
    dataset_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Conversation).filter(Conversation.organization_id == current_user.organization_id)
    if dataset_id:
        query = query.filter(Conversation.dataset_id == dataset_id)
    
    convs = query.order_by(Conversation.updated_at.desc()).all()
    res = []
    for c in convs:
        msg_count = db.query(Message).filter(Message.conversation_id == c.id).count()
        dataset = db.query(Dataset).filter(Dataset.id == c.dataset_id).first()
        res.append({
            "id": c.id,
            "title": c.title,
            "dataset_id": c.dataset_id,
            "dataset_name": dataset.name if dataset else "Dataset",
            "message_count": msg_count,
            "created_at": c.created_at,
            "updated_at": c.updated_at
        })
    return res

@router.get("/conversations/{conversation_id}")
def get_conversation_history(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.organization_id == current_user.organization_id
    ).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    dataset = db.query(Dataset).filter(Dataset.id == conv.dataset_id).first()
    messages = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.created_at.asc()).all()

    formatted_messages = []
    for m in messages:
        steps = json.loads(m.reasoning_steps) if m.reasoning_steps else []
        chart_config = json.loads(m.chart_config) if m.chart_config else None
        query_rows = json.loads(m.query_result) if m.query_result else []
        assumptions = json.loads(m.assumptions) if m.assumptions else []
        limitations = json.loads(m.limitations) if m.limitations else []

        formatted_messages.append({
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "sender_agent": m.sender_agent,
            "steps": steps,
            "sql_query": m.sql_query,
            "query_sample": query_rows,
            "chart_config": chart_config,
            "confidence_score": m.confidence_score,
            "assumptions": assumptions,
            "limitations": limitations,
            "created_at": m.created_at
        })

    return {
        "id": conv.id,
        "title": conv.title,
        "dataset_id": conv.dataset_id,
        "dataset_name": dataset.name if dataset else "Dataset",
        "messages": formatted_messages
    }

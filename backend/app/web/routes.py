import os
import re
import csv
import io
import json
import uuid
from typing import Optional
from fastapi import APIRouter, Request, Depends, Form, UploadFile, File
from fastapi.responses import HTMLResponse, RedirectResponse, StreamingResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import verify_password, hash_password, create_access_token
from app.models.user import User, UserRole
from app.models.organization import Organization, Workspace
from app.models.dataset import Dataset
from app.models.conversation import Conversation, Message
from app.models.report import Report
from app.schemas.profiling import ProfilingReport
from app.services.ingestion_service import DataIngestionService
from app.services.profiling_service import DataProfilingService
from app.services.sql_engine import sql_engine
from app.services.analytics_service import AnalyticsEngine
from app.services.agents.workflow import investigation_workflow
from app.services.report_service import ReportGenerationService
from app.web.helpers import (
    templates,
    get_web_user,
    get_org_datasets,
    resolve_active_dataset,
    base_context,
)

router = APIRouter(include_in_schema=False)


def _safe_redirect(path: str, fallback: str = "/dashboard") -> str:
    if not path or not path.startswith("/") or path.startswith("//"):
        return fallback
    return path


def _auth_redirect():
    return RedirectResponse(url="/auth", status_code=303)


def _load_profiling_report(dataset: Dataset, db: Session) -> ProfilingReport:
    if dataset.profiling_summary:
        try:
            return ProfilingReport(**json.loads(dataset.profiling_summary))
        except Exception:
            pass
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    report = DataProfilingService.profile_dataframe(df, dataset.id)
    dataset.quality_score = report.overall_quality_score
    dataset.profiling_summary = report.model_dump_json()
    dataset.cleaning_recommendations = json.dumps([r.model_dump() for r in report.recommendations])
    dataset.schema_metadata = json.dumps([
        {"name": c.name, "type": c.data_type, "semantic_type": c.semantic_type}
        for c in report.columns
    ])
    db.commit()
    db.refresh(dataset)
    return report


def _run_langgraph_investigation(
    dataset: Dataset,
    question: str,
    user: User,
    db: Session,
    conversation_id: Optional[str] = None,
) -> Conversation:
    conversation = None
    if conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.organization_id == user.organization_id,
        ).first()

    if not conversation:
        title = question[:50] + ("..." if len(question) > 50 else "")
        conversation = Conversation(
            title=title,
            dataset_id=dataset.id,
            user_id=user.id,
            organization_id=user.organization_id,
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    user_msg = Message(conversation_id=conversation.id, role="user", content=question)
    db.add(user_msg)
    db.commit()

    if dataset.schema_metadata:
        schema_info = json.loads(dataset.schema_metadata)
    else:
        df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
        schema_info = [{"name": c, "type": str(df[c].dtype), "semantic_type": "text"} for c in df.columns]

    initial_state = {
        "question": question,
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
        "error": None,
    }

    final_state = investigation_workflow.invoke(initial_state)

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
        limitations=json.dumps(final_state.get("limitations")),
    )
    db.add(assistant_msg)
    db.commit()
    return conversation


def _format_conversation_messages(messages):
    formatted = []
    for m in messages:
        steps = json.loads(m.reasoning_steps) if m.reasoning_steps else []
        chart_config = json.loads(m.chart_config) if m.chart_config else None
        query_rows = json.loads(m.query_result) if m.query_result else []
        assumptions = json.loads(m.assumptions) if m.assumptions else []
        limitations = json.loads(m.limitations) if m.limitations else []
        formatted.append({
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "steps": steps,
            "sql_query": m.sql_query,
            "query_sample": query_rows,
            "sample_cols": list(query_rows[0].keys()) if query_rows else [],
            "chart_config": chart_config,
            "confidence_score": m.confidence_score if m.confidence_score is not None else 0.85,
            "confidence_pct": round(float(m.confidence_score if m.confidence_score is not None else 0.85) * 100),
            "assumptions": assumptions,
            "limitations": limitations,
            "created_at": m.created_at,
        })
    return formatted


# ---------------------------------------------------------------------------
# 1. Landing & 2. Authentication
# ---------------------------------------------------------------------------

@router.get("/", response_class=HTMLResponse)
def landing_page(request: Request, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    ctx = base_context(request, db, user, "landing")
    return templates.TemplateResponse(request, "landing.html", ctx)


@router.get("/auth", response_class=HTMLResponse)
def auth_page(request: Request, mode: str = "login", db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if user:
        return RedirectResponse(url="/dashboard", status_code=303)
    ctx = base_context(request, db, None, "auth")
    ctx["mode"] = "register" if mode == "register" else "login"
    return templates.TemplateResponse(request, "auth.html", ctx)


@router.post("/auth/login")
def web_login(
    request: Request,
    email: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == email.strip()).first()
    if not user or not verify_password(password, user.hashed_password):
        ctx = base_context(request, db, None, "auth", error="Incorrect email or password.")
        ctx["mode"] = "login"
        return templates.TemplateResponse(request, "auth.html", ctx, status_code=401)
    if not user.is_active:
        ctx = base_context(request, db, None, "auth", error="Account is deactivated.")
        ctx["mode"] = "login"
        return templates.TemplateResponse(request, "auth.html", ctx, status_code=400)

    token = create_access_token(data={
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "org_id": user.organization_id,
    })
    resp = RedirectResponse(url="/dashboard", status_code=303)
    resp.set_cookie("sherlock_session", token, httponly=True, samesite="lax", max_age=86400)
    return resp


@router.post("/auth/register")
def web_register(
    request: Request,
    full_name: str = Form(...),
    organization_name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form("analyst"),
    db: Session = Depends(get_db),
):
    existing = db.query(User).filter(User.email == email.strip()).first()
    if existing:
        ctx = base_context(request, db, None, "auth", error="An account with this email already exists.")
        ctx["mode"] = "register"
        return templates.TemplateResponse(request, "auth.html", ctx, status_code=400)

    slug = re.sub(r"[^a-zA-Z0-9-]", "", organization_name.lower().replace(" ", "-")) or "default-org"
    org = db.query(Organization).filter(Organization.slug == slug).first()
    if not org:
        org = Organization(name=organization_name.strip(), slug=slug)
        db.add(org)
        db.commit()
        db.refresh(org)
        ws = Workspace(name="Main Workspace", description="Default organization workspace", organization_id=org.id)
        db.add(ws)
        db.commit()

    user = User(
        email=email.strip(),
        hashed_password=hash_password(password),
        full_name=full_name.strip(),
        role=role or UserRole.OWNER.value,
        organization_id=org.id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(data={
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "org_id": org.id,
    })
    resp = RedirectResponse(url="/dashboard", status_code=303)
    resp.set_cookie("sherlock_session", token, httponly=True, samesite="lax", max_age=86400)
    return resp


@router.post("/auth/logout")
def web_logout():
    resp = RedirectResponse(url="/auth", status_code=303)
    resp.delete_cookie("sherlock_session")
    resp.delete_cookie("sherlock_dataset_id")
    return resp


@router.post("/switch-dataset")
def switch_dataset(
    request: Request,
    dataset_id: str = Form(...),
    next_url: str = Form("/dashboard"),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    ds = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.organization_id == user.organization_id).first()
    resp = RedirectResponse(url=_safe_redirect(next_url), status_code=303)
    if ds:
        resp.set_cookie("sherlock_dataset_id", ds.id, samesite="lax", max_age=86400 * 30)
    return resp


@router.post("/toggle-theme")
def toggle_theme(request: Request, next_url: str = Form("/dashboard")):
    current = request.cookies.get("sherlock_theme", "dark")
    new_theme = "light" if current == "dark" else "dark"
    resp = RedirectResponse(url=_safe_redirect(next_url), status_code=303)
    resp.set_cookie("sherlock_theme", new_theme, samesite="lax", max_age=86400 * 365)
    return resp


# ---------------------------------------------------------------------------
# 3. Main Dashboard
# ---------------------------------------------------------------------------

SUGGESTED_QUESTIONS = [
    "Why did our revenue or profit margin decrease in specific regions?",
    "Which products or segments generate the highest profit?",
    "Identify unusual or anomalous high-value transactions.",
    "Predict next 6 months sales trend and growth trajectory.",
    "Which customer segment has the highest churn risk?",
    "Generate a complete business performance summary.",
]


@router.get("/dashboard", response_class=HTMLResponse)
def dashboard_page(request: Request, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    report_count = db.query(Report).filter(Report.created_by_id == user.id).count()
    ctx = base_context(request, db, user, "dashboard", datasets, active_ds)
    ctx["report_count"] = report_count
    ctx["suggested_questions"] = SUGGESTED_QUESTIONS
    return templates.TemplateResponse(request, "dashboard.html", ctx)


# ---------------------------------------------------------------------------
# 4. Dataset Management
# ---------------------------------------------------------------------------

@router.get("/datasets", response_class=HTMLResponse)
def datasets_page(
    request: Request,
    tab: str = "upload",
    preview_id: Optional[str] = None,
    msg: Optional[str] = None,
    err: Optional[str] = None,
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    preview_data = None
    if preview_id:
        target = db.query(Dataset).filter(Dataset.id == preview_id, Dataset.organization_id == user.organization_id).first()
        if target:
            try:
                df = DataIngestionService.load_dataframe_from_file(target.file_path, target.file_type)
                sample_df = df.head(50)
                preview_data = {
                    "name": target.name,
                    "row_count": target.row_count,
                    "columns": df.columns.tolist(),
                    "rows": sample_df.replace({float("nan"): None}).to_dict(orient="records"),
                }
            except Exception as exc:
                err = f"Failed to preview dataset: {exc}"

    ctx = base_context(request, db, user, "datasets", datasets, active_ds, error=err, success=msg)
    ctx["tab"] = "db" if tab == "db" else "upload"
    ctx["preview_data"] = preview_data
    return templates.TemplateResponse(request, "datasets.html", ctx)


@router.post("/datasets/upload")
async def web_upload_dataset(
    request: Request,
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    if user.role not in (UserRole.OWNER.value, UserRole.ADMIN.value, UserRole.ANALYST.value):
        return RedirectResponse(url="/datasets?err=Insufficient+role+permissions", status_code=303)

    try:
        ds = await DataIngestionService.process_file_upload(
            file=file,
            db=db,
            current_user=user,
            custom_name=name or None,
            custom_description=description or None,
        )
        resp = RedirectResponse(url=f"/datasets?msg=Successfully+ingested+{ds.name}", status_code=303)
        resp.set_cookie("sherlock_dataset_id", ds.id, samesite="lax", max_age=86400 * 30)
        return resp
    except Exception as exc:
        detail = getattr(exc, "detail", str(exc))
        return RedirectResponse(url=f"/datasets?err={detail}", status_code=303)


@router.post("/datasets/connect-db")
def web_connect_db(
    request: Request,
    db_type: str = Form(...),
    host: str = Form(...),
    port: int = Form(...),
    database_name: str = Form(...),
    username: str = Form(...),
    password: str = Form(...),
    query_or_table: str = Form(...),
    name: str = Form(...),
    description: str = Form(""),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    try:
        ds = DataIngestionService.connect_external_database(
            db_type=db_type,
            host=host,
            port=port,
            database_name=database_name,
            username=username,
            password=password,
            query_or_table=query_or_table,
            name=name,
            description=description,
            db=db,
            current_user=user,
        )
        resp = RedirectResponse(url=f"/datasets?tab=db&msg=Synced+{ds.name}", status_code=303)
        resp.set_cookie("sherlock_dataset_id", ds.id, samesite="lax", max_age=86400 * 30)
        return resp
    except Exception as exc:
        detail = getattr(exc, "detail", str(exc))
        return RedirectResponse(url=f"/datasets?tab=db&err={detail}", status_code=303)


@router.post("/datasets/{dataset_id}/delete")
def web_delete_dataset(request: Request, dataset_id: str, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    if user.role not in (UserRole.OWNER.value, UserRole.ADMIN.value):
        return RedirectResponse(url="/datasets?err=Only+Owners+or+Admins+can+delete+datasets", status_code=303)
    ds = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.organization_id == user.organization_id).first()
    if ds:
        db.delete(ds)
        db.commit()
    return RedirectResponse(url="/datasets?msg=Dataset+deleted", status_code=303)


# ---------------------------------------------------------------------------
# 5. Intelligent Profiling
# ---------------------------------------------------------------------------

@router.get("/profiling", response_class=HTMLResponse)
def profiling_page(request: Request, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    report = None
    err = None
    if active_ds:
        try:
            report = _load_profiling_report(active_ds, db)
        except Exception as exc:
            err = f"Failed to profile dataset: {exc}"

    ctx = base_context(request, db, user, "profiling", datasets, active_ds, error=err)
    ctx["report"] = report
    return templates.TemplateResponse(request, "profiling.html", ctx)


# ---------------------------------------------------------------------------
# 6. AI Analyst Workspace
# ---------------------------------------------------------------------------

@router.get("/ai-analyst", response_class=HTMLResponse)
def ai_analyst_page(
    request: Request,
    conversation_id: Optional[str] = None,
    q: Optional[str] = None,
    dataset_id: Optional[str] = None,
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets, override_id=dataset_id)

    err = None
    messages = []
    conv = None

    if active_ds and q and not conversation_id:
        try:
            conv = _run_langgraph_investigation(active_ds, q.strip(), user, db)
            conversation_id = conv.id
        except Exception as exc:
            err = str(exc)

    if conversation_id:
        conv = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.organization_id == user.organization_id,
        ).first()
        if conv:
            active_ds = resolve_active_dataset(request, datasets, override_id=conv.dataset_id)
            raw_msgs = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.created_at.asc()).all()
            messages = _format_conversation_messages(raw_msgs)

    ctx = base_context(request, db, user, "ai-analyst", datasets, active_ds, error=err)
    ctx["conversation"] = conv
    ctx["messages"] = messages
    ctx["sample_prompts"] = [
        "Why did our profit margin decrease or vary by region?",
        "Which products or categories generate the highest revenue and profit?",
        "Detect unusual or anomalous values in the dataset.",
        "Summarize key drivers and customer segments.",
    ]
    resp = templates.TemplateResponse(request, "ai_analyst.html", ctx)
    if active_ds:
        resp.set_cookie("sherlock_dataset_id", active_ds.id, samesite="lax", max_age=86400 * 30)
    return resp


@router.post("/ai-analyst/investigate", response_class=HTMLResponse)
def ai_analyst_investigate(
    request: Request,
    question: str = Form(...),
    conversation_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    if not active_ds:
        return RedirectResponse(url="/datasets?err=Upload+a+dataset+first", status_code=303)

    conv = _run_langgraph_investigation(active_ds, question.strip(), user, db, conversation_id=conversation_id or None)
    return RedirectResponse(url=f"/ai-analyst?conversation_id={conv.id}", status_code=303)


# ---------------------------------------------------------------------------
# 7. SQL Query Explorer
# ---------------------------------------------------------------------------

def _load_schema_columns(dataset: Dataset):
    df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
    return [{"name": c, "type": str(df[c].dtype)} for c in df.columns]


@router.get("/sql-explorer", response_class=HTMLResponse)
def sql_explorer_page(request: Request, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    schema_cols = []
    default_query = ""
    err = None
    if active_ds:
        default_query = f"SELECT * FROM {active_ds.table_name} LIMIT 50;"
        try:
            schema_cols = _load_schema_columns(active_ds)
        except Exception as exc:
            err = str(exc)

    ctx = base_context(request, db, user, "sql-explorer", datasets, active_ds, error=err)
    ctx["schema_cols"] = schema_cols
    ctx["query_text"] = default_query
    ctx["query_result"] = None
    return templates.TemplateResponse(request, "sql_explorer.html", ctx)


@router.post("/sql-explorer/execute", response_class=HTMLResponse)
def sql_explorer_execute(
    request: Request,
    query: str = Form(...),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    if not active_ds:
        return RedirectResponse(url="/datasets", status_code=303)

    schema_cols = _load_schema_columns(active_ds)
    query_result = None
    err = None
    try:
        query_result = sql_engine.execute_safe_query(
            query=query,
            table_name=active_ds.table_name,
            file_path=active_ds.file_path,
            file_type=active_ds.file_type,
            limit=500,
        )
    except Exception as exc:
        err = str(exc)

    ctx = base_context(request, db, user, "sql-explorer", datasets, active_ds, error=err)
    ctx["schema_cols"] = schema_cols
    ctx["query_text"] = query
    ctx["query_result"] = query_result
    return templates.TemplateResponse(request, "sql_explorer.html", ctx)


@router.post("/sql-explorer/export-csv")
def sql_explorer_export_csv(
    request: Request,
    query: str = Form(...),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    if not active_ds:
        return RedirectResponse(url="/sql-explorer", status_code=303)

    res = sql_engine.execute_safe_query(
        query=query,
        table_name=active_ds.table_name,
        file_path=active_ds.file_path,
        file_type=active_ds.file_type,
        limit=5000,
    )
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(res["columns"])
    for row in res["rows"]:
        writer.writerow([row.get(c, "") for c in res["columns"]])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={active_ds.table_name}_query.csv"},
    )


# ---------------------------------------------------------------------------
# 8. Analytics Engine Dashboard
# ---------------------------------------------------------------------------

def _build_analytics_context(active_ds: Dataset, tab: str, result: Optional[dict] = None, params: Optional[dict] = None):
    df = DataIngestionService.load_dataframe_from_file(active_ds.file_path, active_ds.file_type)
    cols = [{"name": c, "type": str(df[c].dtype)} for c in df.columns]
    numeric_cols = [c["name"] for c in cols if any(k in c["type"].lower() for k in ("int", "float", "double", "decimal")) and "bool" not in c["type"].lower()]
    date_candidates = [c["name"] for c in cols if any(k in c["name"].lower() for k in ("date", "time", "month", "year", "day")) or "datetime" in c["type"].lower()]
    chart_config = None

    if tab == "stats" and result is None:
        result = AnalyticsEngine.descriptive_statistics(df)

    if tab == "forecast" and result:
        combined = [
            {"date": h["date"], "actual": h["actual"], "forecast": h["trend"]}
            for h in result.get("history", [])
        ] + [
            {"date": f["date"], "actual": None, "forecast": f["forecast"]}
            for f in result.get("forecast", [])
        ]
        chart_config = {
            "chart_type": "line",
            "title": f"Time-Series Forecast: {result['value_column']} (+{result['forecast_periods']} periods)",
            "x_axis": "date",
            "y_axis": "actual",
            "secondary_y": "forecast",
            "series_name": "Actual",
            "data": combined,
        }
    elif tab == "anomalies" and result and result.get("sample_anomalies"):
        chart_config = {
            "chart_type": "bar",
            "title": "Top Detected Anomalies by Severity Score (Isolation Forest)",
            "x_axis": "row_index",
            "y_axis": "severity_score",
            "series_name": "Anomaly Severity",
            "data": [
                {"row_index": f"Row #{s['row_index']}", "severity_score": s["severity_score"]}
                for s in result["sample_anomalies"]
            ],
        }
    elif tab == "clustering" and result and result.get("clusters"):
        chart_config = {
            "chart_type": "pie",
            "title": "KMeans Cluster Population Distribution",
            "x_axis": "name",
            "y_axis": "size",
            "series_name": "Cluster Size",
            "data": [
                {"name": f"Cluster {c['cluster_id'] + 1}", "size": c["size"]}
                for c in result["clusters"]
            ],
        }

    return {
        "all_cols": [c["name"] for c in cols],
        "numeric_cols": numeric_cols,
        "date_col_default": (params or {}).get("time_column") or (date_candidates[0] if date_candidates else (cols[0]["name"] if cols else "")),
        "val_col_default": (params or {}).get("value_column") or (numeric_cols[0] if numeric_cols else (cols[1]["name"] if len(cols) > 1 else "")),
        "horizon_default": (params or {}).get("horizon_periods", 6),
        "contamination_default": (params or {}).get("contamination", 0.05),
        "clusters_default": (params or {}).get("n_clusters", 3),
        "result": result,
        "chart_config": chart_config,
    }


@router.get("/analytics", response_class=HTMLResponse)
def analytics_page(request: Request, tab: str = "stats", db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    valid_tab = tab if tab in ("stats", "forecast", "anomalies", "clustering") else "stats"

    extra = {}
    err = None
    if active_ds:
        try:
            extra = _build_analytics_context(active_ds, valid_tab)
        except Exception as exc:
            err = str(exc)

    ctx = base_context(request, db, user, "analytics", datasets, active_ds, error=err)
    ctx["tab"] = valid_tab
    ctx.update(extra)
    return templates.TemplateResponse(request, "analytics.html", ctx)


@router.post("/analytics/run", response_class=HTMLResponse)
def analytics_run(
    request: Request,
    tab: str = Form(...),
    time_column: Optional[str] = Form(None),
    value_column: Optional[str] = Form(None),
    horizon_periods: int = Form(6),
    contamination: float = Form(0.05),
    n_clusters: int = Form(3),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)
    if not active_ds:
        return RedirectResponse(url="/datasets", status_code=303)

    df = DataIngestionService.load_dataframe_from_file(active_ds.file_path, active_ds.file_type)
    err = None
    result = None

    if tab == "stats":
        result = AnalyticsEngine.descriptive_statistics(df)
    elif tab == "forecast":
        res = AnalyticsEngine.forecast_trend(df, time_column or "", value_column or "", horizon_periods)
        if "error" in res:
            err = res["error"]
        else:
            result = res
    elif tab == "anomalies":
        res = AnalyticsEngine.detect_anomalies(df, None, contamination)
        if "error" in res:
            err = res["error"]
        else:
            result = res
    elif tab == "clustering":
        res = AnalyticsEngine.cluster_segmentation(df, None, n_clusters)
        if "error" in res:
            err = res["error"]
        else:
            result = res

    extra = _build_analytics_context(
        active_ds,
        tab,
        result=result,
        params={
            "time_column": time_column,
            "value_column": value_column,
            "horizon_periods": horizon_periods,
            "contamination": contamination,
            "n_clusters": n_clusters,
        },
    )
    ctx = base_context(request, db, user, "analytics", datasets, active_ds, error=err)
    ctx["tab"] = tab
    ctx.update(extra)
    return templates.TemplateResponse(request, "analytics.html", ctx)


# ---------------------------------------------------------------------------
# 9. Executive Reports
# ---------------------------------------------------------------------------

@router.get("/reports", response_class=HTMLResponse)
def reports_page(
    request: Request,
    title: Optional[str] = None,
    conversation_id: Optional[str] = None,
    msg: Optional[str] = None,
    err: Optional[str] = None,
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    raw_reports = db.query(Report).filter(Report.created_by_id == user.id).order_by(Report.created_at.desc()).all()
    reports = []
    for r in raw_reports:
        reports.append({
            "id": r.id,
            "title": r.title,
            "description": r.description,
            "executive_summary": r.executive_summary,
            "findings": json.loads(r.findings_json) if r.findings_json else [],
            "recommendations": json.loads(r.recommendations_json) if r.recommendations_json else [],
            "pdf_url": f"/api/v1/reports/{r.id}/download-pdf",
            "excel_url": f"/api/v1/reports/{r.id}/download-excel",
            "csv_url": f"/reports/{r.id}/download-csv",
            "created_at": r.created_at,
        })

    ctx = base_context(request, db, user, "reports", datasets, active_ds, error=err, success=msg)
    ctx["reports"] = reports
    ctx["draft_title"] = title or (f"Executive Performance Report - {active_ds.name}" if active_ds else "Business Intelligence Report")
    ctx["draft_conversation_id"] = conversation_id or ""
    return templates.TemplateResponse(request, "reports.html", ctx)


@router.post("/reports/generate")
def web_generate_report(
    request: Request,
    dataset_id: str = Form(...),
    title: str = Form(...),
    description: str = Form(""),
    conversation_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.organization_id == user.organization_id).first()
    if not dataset:
        return RedirectResponse(url="/reports?err=Dataset+not+found", status_code=303)

    findings = []
    recommendations = []
    exec_summary = "Comprehensive business performance evaluation conducted by SHERLOCK AI."
    sample_rows = []

    if conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
        if conv:
            last_msg = db.query(Message).filter(
                Message.conversation_id == conv.id,
                Message.role == "assistant"
            ).order_by(Message.created_at.desc()).first()
            if last_msg:
                exec_summary = last_msg.content
                if last_msg.query_result:
                    sample_rows = json.loads(last_msg.query_result)

    if not findings and dataset.cleaning_recommendations:
        recs = json.loads(dataset.cleaning_recommendations)
        recommendations = [
            {
                "title": r.get("issue_type", "Quality Check").replace("_", " ").title(),
                "action": r.get("recommended_action", "Review data fields"),
                "expected_impact": r.get("impact", "High accuracy"),
                "priority": "Immediate" if r.get("severity") == "high" else "Near-Term",
            }
            for r in recs[:5]
        ]

    if not findings:
        findings = [
            {
                "title": "Dataset Volume & Ingestion Integrity",
                "description": f"Verified {dataset.row_count} total records across {dataset.column_count} dimensions.",
                "evidence_metrics": {"rows": dataset.row_count, "columns": dataset.column_count},
                "severity": "positive",
            },
            {
                "title": "Data Quality Health Index",
                "description": f"Automated quality score computed at {dataset.quality_score}/100.",
                "evidence_metrics": {"quality_score": dataset.quality_score},
                "severity": "positive" if dataset.quality_score >= 80 else "warning",
            },
        ]

    if not recommendations:
        recommendations = [
            {
                "title": "Metric Optimization",
                "action": "Focus marketing and operational expenditure on highest-margin product lines.",
                "expected_impact": "12-15% margin expansion",
                "priority": "immediate",
            },
            {
                "title": "Continuous Pipeline Monitoring",
                "action": "Integrate automated anomaly alerts for sudden volume dips.",
                "expected_impact": "Early fraud and churn detection",
                "priority": "near_term",
            },
        ]

    if not sample_rows:
        df = DataIngestionService.load_dataframe_from_file(dataset.file_path, dataset.file_type)
        sample_rows = df.head(20).replace({float("nan"): None}).to_dict(orient="records")

    report_id = str(uuid.uuid4())
    pdf_path = ReportGenerationService.generate_pdf_report(
        report_id=report_id,
        title=title,
        executive_summary=exec_summary,
        findings=findings,
        recommendations=recommendations,
        dataset_name=dataset.name,
        sample_rows=sample_rows,
    )
    excel_path = ReportGenerationService.generate_excel_report(
        report_id=report_id,
        title=title,
        executive_summary=exec_summary,
        findings=findings,
        recommendations=recommendations,
        sample_rows=sample_rows,
    )

    rep = Report(
        id=report_id,
        title=title,
        description=description or f"Analysis report for {dataset.name}",
        dataset_id=dataset.id,
        conversation_id=conversation_id or None,
        executive_summary=exec_summary,
        findings_json=json.dumps(findings),
        recommendations_json=json.dumps(recommendations),
        pdf_path=pdf_path,
        excel_path=excel_path,
        created_by_id=user.id,
    )
    db.add(rep)
    db.commit()
    return RedirectResponse(url="/reports?msg=Executive+PDF+and+Excel+report+generated", status_code=303)


@router.get("/reports/{report_id}/download-csv")
def web_download_report_csv(request: Request, report_id: str, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    rep = db.query(Report).filter(Report.id == report_id, Report.created_by_id == user.id).first()
    if not rep:
        return RedirectResponse(url="/reports?err=Report+not+found", status_code=303)

    findings = json.loads(rep.findings_json) if rep.findings_json else []
    recs = json.loads(rep.recommendations_json) if rep.recommendations_json else []
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Section", "Title", "Detail", "Priority_or_Severity"])
    writer.writerow(["Executive Summary", rep.title, rep.executive_summary, "Info"])
    for f in findings:
        writer.writerow(["Finding", f.get("title", ""), f.get("description", ""), f.get("severity", "")])
    for rec in recs:
        writer.writerow(["Recommendation", rec.get("title", ""), rec.get("action", ""), rec.get("priority", "")])
    buf.seek(0)
    safe_name = re.sub(r"[^a-zA-Z0-9_-]", "_", rep.title)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={safe_name}.csv"},
    )


# ---------------------------------------------------------------------------
# 10. Investigation History
# ---------------------------------------------------------------------------

@router.get("/conversations", response_class=HTMLResponse)
def conversations_page(request: Request, dataset_id: Optional[str] = None, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    q = db.query(Conversation).filter(Conversation.organization_id == user.organization_id)
    if dataset_id:
        q = q.filter(Conversation.dataset_id == dataset_id)
    convs = q.order_by(Conversation.updated_at.desc()).all()

    items = []
    for c in convs:
        ds = db.query(Dataset).filter(Dataset.id == c.dataset_id).first()
        msg_count = db.query(Message).filter(Message.conversation_id == c.id).count()
        items.append({
            "id": c.id,
            "title": c.title,
            "dataset_id": c.dataset_id,
            "dataset_name": ds.name if ds else "Dataset",
            "message_count": msg_count,
            "updated_at": c.updated_at,
        })

    ctx = base_context(request, db, user, "conversations", datasets, active_ds)
    ctx["conversations"] = items
    ctx["filter_dataset_id"] = dataset_id or ""
    return templates.TemplateResponse(request, "conversations.html", ctx)


# ---------------------------------------------------------------------------
# 11. Settings
# ---------------------------------------------------------------------------

@router.get("/settings", response_class=HTMLResponse)
def settings_page(request: Request, msg: Optional[str] = None, err: Optional[str] = None, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    ctx = base_context(request, db, user, "settings", datasets, active_ds, error=err, success=msg)
    ctx["config"] = {
        "llm_provider": settings.LLM_PROVIDER,
        "has_openai_key": bool(settings.OPENAI_API_KEY),
        "has_gemini_key": bool(settings.GEMINI_API_KEY),
        "max_query_rows": settings.MAX_QUERY_ROWS,
        "query_timeout_seconds": settings.QUERY_TIMEOUT_SECONDS,
        "max_upload_size_mb": settings.MAX_UPLOAD_SIZE_MB,
        "allowed_extensions": settings.ALLOWED_EXTENSIONS,
    }
    return templates.TemplateResponse(request, "settings.html", ctx)


@router.post("/settings")
def web_update_settings(
    request: Request,
    llm_provider: str = Form(...),
    openai_api_key: Optional[str] = Form(None),
    gemini_api_key: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    if user.role not in (UserRole.OWNER.value, UserRole.ADMIN.value):
        return RedirectResponse(url="/settings?err=Admin+or+Owner+role+required", status_code=303)

    settings.LLM_PROVIDER = llm_provider.strip().lower()
    if openai_api_key and openai_api_key.strip():
        settings.OPENAI_API_KEY = openai_api_key.strip()
    if gemini_api_key and gemini_api_key.strip():
        settings.GEMINI_API_KEY = gemini_api_key.strip()

    return RedirectResponse(url=f"/settings?msg=Configuration+saved.+Active+provider:+{settings.LLM_PROVIDER.upper()}", status_code=303)


# ---------------------------------------------------------------------------
# 12. Organization & Workspaces
# ---------------------------------------------------------------------------

@router.get("/organization", response_class=HTMLResponse)
def organization_page(request: Request, msg: Optional[str] = None, err: Optional[str] = None, db: Session = Depends(get_db)):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    datasets = get_org_datasets(db, user)
    active_ds = resolve_active_dataset(request, datasets)

    members = db.query(User).filter(User.organization_id == user.organization_id).all()
    workspaces = db.query(Workspace).filter(Workspace.organization_id == user.organization_id).all()

    ctx = base_context(request, db, user, "organization", datasets, active_ds, error=err, success=msg)
    ctx["members"] = members
    ctx["workspaces"] = workspaces
    return templates.TemplateResponse(request, "organization.html", ctx)


@router.post("/organization/workspaces")
def web_create_workspace(
    request: Request,
    name: str = Form(...),
    description: str = Form(""),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    if user.role not in (UserRole.OWNER.value, UserRole.ADMIN.value):
        return RedirectResponse(url="/organization?err=Admin+or+Owner+role+required", status_code=303)

    ws = Workspace(name=name.strip(), description=description.strip(), organization_id=user.organization_id)
    db.add(ws)
    db.commit()
    return RedirectResponse(url="/organization?msg=Workspace+created+successfully", status_code=303)


@router.post("/organization/invite")
def web_invite_member(
    request: Request,
    full_name: str = Form(...),
    email: str = Form(...),
    role: str = Form("analyst"),
    initial_password: str = Form("WelcomeSherlock2026!"),
    db: Session = Depends(get_db),
):
    user = get_web_user(request, db)
    if not user:
        return _auth_redirect()
    if user.role not in (UserRole.OWNER.value, UserRole.ADMIN.value):
        return RedirectResponse(url="/organization?err=Admin+or+Owner+role+required", status_code=303)

    existing = db.query(User).filter(User.email == email.strip()).first()
    if existing:
        return RedirectResponse(url="/organization?err=A+user+with+this+email+already+exists", status_code=303)

    new_user = User(
        email=email.strip(),
        full_name=full_name.strip(),
        role=role,
        hashed_password=hash_password(initial_password),
        organization_id=user.organization_id,
        is_active=True,
    )
    db.add(new_user)
    db.commit()
    return RedirectResponse(url=f"/organization?msg=Invited+{full_name.strip()}+as+{role}", status_code=303)

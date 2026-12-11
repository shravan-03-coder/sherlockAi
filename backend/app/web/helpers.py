import os
import json
import math
import html
import re
from datetime import datetime
from typing import Optional, List, Any
from fastapi import Request
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import decode_access_token
from app.models.user import User
from app.models.organization import Organization
from app.models.dataset import Dataset

FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "frontend"))
TEMPLATES_DIR = os.path.join(FRONTEND_DIR, "templates")

templates = Jinja2Templates(directory=TEMPLATES_DIR)


def fmt_bytes(size: Optional[int]) -> str:
    if not size or size <= 0:
        return "0 B"
    units = ["B", "KB", "MB", "GB"]
    idx = min(int(math.log(size, 1024)), len(units) - 1)
    val = size / (1024 ** idx)
    return f"{val:.0f} {units[idx]}" if idx == 0 else f"{val:.1f} {units[idx]}"


def fmt_num(val: Any) -> str:
    if val is None or val == "":
        return "—"
    try:
        num = float(val)
        if math.isnan(num) or math.isinf(num):
            return "—"
        if num.is_integer():
            return f"{int(num):,}"
        return f"{num:,.4f}".rstrip("0").rstrip(".")
    except (TypeError, ValueError):
        return str(val)


def fmt_date(val: Any) -> str:
    if not val:
        return "—"
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d %H:%M")
    try:
        dt = datetime.fromisoformat(str(val).replace("Z", "+00:00"))
        return dt.strftime("%Y-%m-%d %H:%M")
    except Exception:
        return str(val)


def render_narrative(text: Optional[str]) -> str:
    if not text:
        return ""
    safe = html.escape(str(text))
    safe = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", safe)
    safe = re.sub(r"`([^`]+)`", r"<code class='mono inline-code'>\1</code>", safe)
    return safe.replace("\n", "<br/>")


def to_json_str(data: Any) -> str:
    return json.dumps(data, default=str)


templates.env.filters["fmt_bytes"] = fmt_bytes
templates.env.filters["fmt_num"] = fmt_num
templates.env.filters["fmt_date"] = fmt_date
templates.env.filters["narrative"] = render_narrative
templates.env.filters["to_json"] = to_json_str


def get_web_user(request: Request, db: Session) -> Optional[User]:
    token = request.cookies.get("sherlock_session")
    if not token:
        return None
    payload = decode_access_token(token)
    if not payload or not payload.get("user_id"):
        return None
    user = db.query(User).filter(User.id == payload["user_id"], User.is_active == True).first()
    return user


def get_user_org(db: Session, user: User) -> Optional[Organization]:
    if not user:
        return None
    return db.query(Organization).filter(Organization.id == user.organization_id).first()


def get_org_datasets(db: Session, user: User) -> List[Dataset]:
    return (
        db.query(Dataset)
        .filter(Dataset.organization_id == user.organization_id)
        .order_by(Dataset.created_at.desc())
        .all()
    )


def resolve_active_dataset(
    request: Request,
    datasets: List[Dataset],
    override_id: Optional[str] = None
) -> Optional[Dataset]:
    target_id = override_id or request.cookies.get("sherlock_dataset_id")
    if target_id:
        for d in datasets:
            if d.id == target_id:
                return d
    return datasets[0] if datasets else None


def base_context(
    request: Request,
    db: Session,
    user: Optional[User],
    active_page: str,
    datasets: Optional[List[Dataset]] = None,
    active_dataset: Optional[Dataset] = None,
    error: Optional[str] = None,
    success: Optional[str] = None,
) -> dict:
    org = get_user_org(db, user) if user else None
    theme = request.cookies.get("sherlock_theme", "dark")
    if theme not in ("dark", "light"):
        theme = "dark"
    return {
        "request": request,
        "user": user,
        "org": org,
        "active_page": active_page,
        "datasets": datasets or [],
        "active_dataset": active_dataset,
        "llm_provider": settings.LLM_PROVIDER,
        "is_mock": settings.LLM_PROVIDER.lower() == "mock",
        "theme": theme,
        "error": error,
        "success": success,
    }

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel, EmailStr
from app.core.database import get_db
from app.core.security import hash_password
from app.models.user import User, UserRole
from app.models.organization import Organization, Workspace
from app.schemas.auth import UserOut
from app.api.deps import get_current_user, require_role

router = APIRouter(prefix="/organization", tags=["Organization Management"])

class MemberInviteRequest(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "analyst"
    initial_password: str = "WelcomeSherlock2026!"

class WorkspaceCreateRequest(BaseModel):
    name: str
    description: str = ""

@router.get("/")
def get_organization_details(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    org = db.query(Organization).filter(Organization.id == current_user.organization_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    
    user_count = db.query(User).filter(User.organization_id == org.id).count()
    workspace_count = db.query(Workspace).filter(Workspace.organization_id == org.id).count()

    return {
        "id": org.id,
        "name": org.name,
        "slug": org.slug,
        "user_count": user_count,
        "workspace_count": workspace_count,
        "created_at": org.created_at
    }

@router.get("/members", response_model=List[UserOut])
def list_members(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    users = db.query(User).filter(User.organization_id == current_user.organization_id).all()
    org = db.query(Organization).filter(Organization.id == current_user.organization_id).first()
    org_name = org.name if org else ""
    return [
        UserOut(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role,
            organization_id=u.organization_id,
            organization_name=org_name,
            is_active=u.is_active,
            created_at=u.created_at
        ) for u in users
    ]

@router.post("/invite", response_model=UserOut)
def invite_member(
    payload: MemberInviteRequest,
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db)
):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already registered.")

    new_user = User(
        email=payload.email,
        full_name=payload.full_name,
        role=payload.role,
        hashed_password=hash_password(payload.initial_password),
        organization_id=current_user.organization_id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return UserOut(
        id=new_user.id,
        email=new_user.email,
        full_name=new_user.full_name,
        role=new_user.role,
        organization_id=new_user.organization_id,
        organization_name="",
        is_active=new_user.is_active,
        created_at=new_user.created_at
    )

@router.get("/workspaces")
def list_workspaces(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workspaces = db.query(Workspace).filter(Workspace.organization_id == current_user.organization_id).all()
    return workspaces

@router.post("/workspaces")
def create_workspace(
    payload: WorkspaceCreateRequest,
    current_user: User = Depends(require_role([UserRole.OWNER.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db)
):
    ws = Workspace(
        name=payload.name,
        description=payload.description,
        organization_id=current_user.organization_id
    )
    db.add(ws)
    db.commit()
    db.refresh(ws)
    return ws

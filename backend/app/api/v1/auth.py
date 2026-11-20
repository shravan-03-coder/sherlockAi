from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import re
from app.core.database import get_db
from app.core.security import verify_password, hash_password, create_access_token
from app.models.user import User, UserRole
from app.models.organization import Organization, Workspace
from app.schemas.auth import UserRegister, Token, UserOut
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=Token)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    # Check if user already exists
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    # Generate slug for organization
    slug = re.sub(r"[^a-zA-Z0-9-]", "", payload.organization_name.lower().replace(" ", "-"))
    if not slug:
        slug = "default-org"
    
    # Check if org slug exists
    org = db.query(Organization).filter(Organization.slug == slug).first()
    if not org:
        org = Organization(name=payload.organization_name, slug=slug)
        db.add(org)
        db.commit()
        db.refresh(org)
        
        # Create default workspace
        workspace = Workspace(name="Main Workspace", description="Default organization workspace", organization_id=org.id)
        db.add(workspace)
        db.commit()

    # Create user
    user = User(
        email=payload.email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role or UserRole.OWNER.value,
        organization_id=org.id,
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(data={
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "org_id": org.id
    })

    user_out = UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        organization_id=org.id,
        organization_name=org.name,
        is_active=user.is_active,
        created_at=user.created_at
    )

    return Token(access_token=access_token, token_type="bearer", user=user_out)

@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated.")

    org = db.query(Organization).filter(Organization.id == user.organization_id).first()
    org_name = org.name if org else "Default"

    access_token = create_access_token(data={
        "user_id": user.id,
        "email": user.email,
        "role": user.role,
        "org_id": user.organization_id
    })

    user_out = UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        organization_id=user.organization_id,
        organization_name=org_name,
        is_active=user.is_active,
        created_at=user.created_at
    )

    return Token(access_token=access_token, token_type="bearer", user=user_out)

@router.get("/me", response_model=UserOut)
def get_current_user_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    org = db.query(Organization).filter(Organization.id == current_user.organization_id).first()
    return UserOut(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        organization_id=current_user.organization_id,
        organization_name=org.name if org else None,
        is_active=current_user.is_active,
        created_at=current_user.created_at
    )

"""Authentication and User Role Management routes using Google OAuth 2.0."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.auth import (
    create_user_session,
    get_current_user,
    require_roles,
    revoke_session_cookie,
    upsert_google_user,
    verify_google_credential,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.models import AuditLog, Branch, User
from app.schemas import AuthConfigOut, GoogleAuthRequest, UserOut, UserRoleUpdate

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.get("/config", response_model=AuthConfigOut)
def get_auth_config(settings: Settings = Depends(get_settings)):
    """Expose public Google OAuth Client ID configuration status."""
    configured = bool(
        settings.google_client_id
        and not settings.google_client_id.startswith("your-google-oauth-client-id")
    )
    return AuthConfigOut(
        google_client_id_configured=configured,
        google_client_id=settings.google_client_id if configured else "",
    )


@router.post("/google", response_model=UserOut)
def google_sign_in(
    body: GoogleAuthRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Verify Google ID token, upsert user, and issue an HttpOnly DB session cookie."""
    payload = verify_google_credential(body.credential, settings.google_client_id)
    user = upsert_google_user(db, payload, settings)
    create_user_session(db, user, response, settings)
    db.add(
        AuditLog(
            actor_email=user.email,
            action="GOOGLE_LOGIN",
            entity_type="User",
            entity_id=str(user.id),
            details=f"Signed in via Google OAuth ({user.role})",
        )
    )
    db.commit()
    return user


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    """Return the currently authenticated user."""
    return user


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Revoke current DB session and clear the HttpOnly session cookie."""
    revoke_session_cookie(request, response, db, settings)
    return {"ok": True}


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_roles("Admin")),
):
    """List all users (Admin only)."""
    return db.query(User).order_by(User.created_at.asc()).all()


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user_role(
    user_id: int,
    body: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("Admin")),
):
    """Update a user's RBAC role and optional assigned branch (Admin only)."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if body.branch_id is not None:
        branch = db.query(Branch).filter(Branch.id == body.branch_id).first()
        if not branch:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found."
            )

    old_role = target.role
    target.role = body.role
    target.branch_id = body.branch_id
    db.add(
        AuditLog(
            actor_email=admin.email,
            action="ROLE_UPDATED",
            entity_type="User",
            entity_id=str(target.id),
            details=f"Changed {target.email} role from {old_role} to {body.role}",
        )
    )
    db.commit()
    db.refresh(target)
    return target

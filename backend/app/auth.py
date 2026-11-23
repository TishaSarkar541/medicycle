"""Google OAuth 2.0 verification and DB-backed HttpOnly session authentication."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import Cookie, Depends, HTTPException, Request, Response, status
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database import get_db
from app.models import AuditLog, User, UserSession


def _hash_session_token(raw_token: str, secret: str) -> str:
    return hmac.new(
        secret.encode("utf-8"),
        raw_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def verify_google_credential(credential: str, client_id: str) -> dict:
    """Verify a Google Identity Services ID token with Google's public keys."""
    if not client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Google OAuth is not configured on the server. "
                "Set GOOGLE_CLIENT_ID in backend/.env."
            ),
        )
    try:
        payload = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            client_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid Google ID token: {exc}",
        ) from exc
    except GoogleAuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Unable to reach Google authentication servers: {exc}",
        ) from exc

    if not payload.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account email is not verified.",
        )
    return payload


def upsert_google_user(
    db: Session,
    google_payload: dict,
    settings: Settings,
) -> User:
    """Create or update a user from verified Google token claims."""
    sub = str(google_payload["sub"])
    email = str(google_payload["email"]).lower()
    name = str(google_payload.get("name") or email.split("@")[0])
    avatar_url = google_payload.get("picture")

    user = db.query(User).filter(User.google_sub == sub).first()
    if user is None:
        user = db.query(User).filter(User.email == email).first()

    if user is None:
        existing_count = db.query(func.count(User.id)).scalar() or 0
        is_admin = existing_count == 0 or email in settings.admin_email_set
        user = User(
            google_sub=sub,
            email=email,
            name=name,
            avatar_url=avatar_url,
            role="Admin" if is_admin else "Pharmacist",
        )
        db.add(user)
        db.flush()
        db.add(
            AuditLog(
                actor_email=email,
                action="USER_REGISTERED",
                entity_type="User",
                entity_id=str(user.id),
                details=f"Registered via Google OAuth with role {user.role}",
            )
        )
    else:
        user.google_sub = sub
        user.email = email
        user.name = name
        if avatar_url:
            user.avatar_url = avatar_url
        if email in settings.admin_email_set:
            user.role = "Admin"

    db.commit()
    db.refresh(user)
    return user


def create_user_session(
    db: Session,
    user: User,
    response: Response,
    settings: Settings,
) -> UserSession:
    """Create a revocable DB session and attach an HttpOnly cookie."""
    raw_token = secrets.token_urlsafe(48)
    token_hash = _hash_session_token(raw_token, settings.session_secret)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.session_ttl_hours)

    session = UserSession(
        token_hash=token_hash,
        user_id=user.id,
        expires_at=expires_at,
        revoked=False,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=settings.session_cookie_samesite,
        max_age=settings.session_ttl_hours * 3600,
        path="/",
    )
    return session


def revoke_session_cookie(
    request: Request,
    response: Response,
    db: Session,
    settings: Settings,
) -> None:
    """Revoke current session token in DB and clear cookie."""
    raw_token = request.cookies.get(settings.session_cookie_name)
    if raw_token:
        token_hash = _hash_session_token(raw_token, settings.session_secret)
        session = (
            db.query(UserSession)
            .filter(UserSession.token_hash == token_hash)
            .first()
        )
        if session:
            session.revoked = True
            db.commit()

    response.delete_cookie(
        key=settings.session_cookie_name,
        path="/",
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=settings.session_cookie_samesite,
    )


def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    session_cookie: str | None = Cookie(default=None, alias="medicycle_session"),
) -> User | None:
    """Resolve authenticated user from HttpOnly session cookie, or return None."""
    raw_token = session_cookie or request.cookies.get(settings.session_cookie_name)
    if not raw_token:
        return None

    token_hash = _hash_session_token(raw_token, settings.session_secret)
    session = (
        db.query(UserSession)
        .filter(
            UserSession.token_hash == token_hash,
            UserSession.revoked.is_(False),
        )
        .first()
    )
    if session is None:
        return None

    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= datetime.now(timezone.utc):
        return None

    return db.query(User).filter(User.id == session.user_id).first()


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    """Require an authenticated session."""
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in with Google.",
        )
    return user


def require_roles(*allowed_roles: str):
    """Dependency enforcing role-based access control."""

    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied for role '{user.role}'. Required: {', '.join(allowed_roles)}.",
            )
        return user

    return _checker

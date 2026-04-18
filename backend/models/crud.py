import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from models.models import TutoringSession, User


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.scalar(select(User).where(User.email == email))


def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
    return db.scalar(select(User).where(User.id == user_id))


def create_user(db: Session, email: str, hashed_password: str, full_name: str, role: str) -> User:
    user = User(email=email, hashed_password=hashed_password, full_name=full_name, role=role)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def create_session_request(db: Session, student_id: int, scheduled_time: datetime) -> TutoringSession:
    sid = str(uuid.uuid4())
    session = TutoringSession(
        id=sid,
        student_id=student_id,
        tutor_id=None,
        status="pending",
        scheduled_time=scheduled_time,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def list_sessions_for_student(db: Session, student_id: int) -> list[TutoringSession]:
    return list(
        db.scalars(
            select(TutoringSession).where(TutoringSession.student_id == student_id).order_by(TutoringSession.scheduled_time.desc())
        )
    )


def list_pending_sessions(db: Session) -> list[TutoringSession]:
    return list(
        db.scalars(select(TutoringSession).where(TutoringSession.status == "pending").order_by(TutoringSession.scheduled_time.asc()))
    )


def list_sessions_for_tutor(db: Session, tutor_id: int) -> list[TutoringSession]:
    """Sessions this tutor is assigned to (accepted or completed)."""
    return list(
        db.scalars(
            select(TutoringSession)
            .where(TutoringSession.tutor_id == tutor_id)
            .order_by(TutoringSession.scheduled_time.desc())
        )
    )


def get_session(db: Session, session_id: str) -> Optional[TutoringSession]:
    return db.scalar(select(TutoringSession).where(TutoringSession.id == session_id))


def accept_session(db: Session, session_id: str, tutor_id: int) -> Optional[TutoringSession]:
    session = get_session(db, session_id)
    if not session or session.status != "pending":
        return None
    session.tutor_id = tutor_id
    session.status = "active"
    session.activated_at = datetime.now(timezone.utc)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_workspace_snapshot(db: Session, session_id: str, snapshot: str) -> None:
    session = get_session(db, session_id)
    if session:
        session.workspace_snapshot = snapshot
        db.add(session)
        db.commit()

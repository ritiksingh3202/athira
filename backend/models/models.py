from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from models.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)  # student | tutor
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sessions_as_student: Mapped[list[TutoringSession]] = relationship(
        "TutoringSession",
        foreign_keys="TutoringSession.student_id",
        back_populates="student",
    )
    sessions_as_tutor: Mapped[list[TutoringSession]] = relationship(
        "TutoringSession",
        foreign_keys="TutoringSession.tutor_id",
        back_populates="tutor",
    )


class TutoringSession(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    student_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    # NOTE: Avoid `Mapped[T | None]` here — Python 3.14 + SQLAlchemy 2.0 typing helpers can mis-handle PEP604 unions.
    tutor_id = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    scheduled_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    workspace_snapshot = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    activated_at = mapped_column(DateTime(timezone=True), nullable=True)

    student: Mapped[User] = relationship("User", foreign_keys=[student_id], back_populates="sessions_as_student")
    tutor = relationship("User", foreign_keys=[tutor_id], back_populates="sessions_as_tutor")

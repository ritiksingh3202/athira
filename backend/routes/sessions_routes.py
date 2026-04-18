import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from models import crud
from models.database import get_db
from models.models import User
from models.schemas import SessionCreate, SessionOut
from routes.session_serialize import session_out
from websocket.hub import session_hub

router = APIRouter()


def _ensure_student(user: User) -> None:
    if user.role != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Students only")


def _ensure_tutor(user: User) -> None:
    if user.role != "tutor":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Tutors only")


@router.post("/request", response_model=SessionOut)
def request_session(payload: SessionCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> SessionOut:
    _ensure_student(user)
    st = payload.scheduled_time
    if st.tzinfo is None:
        st = st.replace(tzinfo=timezone.utc)
    session = crud.create_session_request(db, student_id=user.id, scheduled_time=st)
    return session_out(db, session)


@router.get("/mine", response_model=list[SessionOut])
def my_sessions(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[SessionOut]:
    if user.role == "student":
        return [session_out(db, s) for s in crud.list_sessions_for_student(db, user.id)]
    if user.role == "tutor":
        return [session_out(db, s) for s in crud.list_sessions_for_tutor(db, user.id)]
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid role")


@router.get("/requests/pending", response_model=list[SessionOut])
def pending_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[SessionOut]:
    _ensure_tutor(user)
    return [session_out(db, s) for s in crud.list_pending_sessions(db)]


@router.post("/{session_id}/accept", response_model=SessionOut)
def accept_session(session_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> SessionOut:
    _ensure_tutor(user)
    session = crud.accept_session(db, session_id, tutor_id=user.id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not available")
    return session_out(db, session)


@router.get("/{session_id}", response_model=SessionOut)
def get_session(session_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> SessionOut:
    session = crud.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if user.id not in (session.student_id, session.tutor_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
    return session_out(db, session)


@router.post("/{session_id}/workspace-snapshot")
def save_workspace_snapshot(
    session_id: str,
    snapshot: dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    session = crud.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    if user.id not in (session.student_id, session.tutor_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
    crud.update_workspace_snapshot(db, session_id, json.dumps(snapshot))
    session_hub.update_room_snapshot(session_id, snapshot)
    return {"ok": True}

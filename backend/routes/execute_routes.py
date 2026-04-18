from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from models import crud
from models.database import get_db
from models.models import User
from models.schemas import ExecuteRequest, ExecuteResponse
from services.execution import run_python_snippet

router = APIRouter()


@router.post("", response_model=ExecuteResponse)
def execute_code(payload: ExecuteRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> ExecuteResponse:
    if payload.session_id:
        session = crud.get_session(db, payload.session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
        if user.id not in (session.student_id, session.tutor_id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant")
        if session.status != "active":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Session must be active to execute")

    stdout, stderr, exit_code, timed_out = run_python_snippet(payload.code)
    return ExecuteResponse(stdout=stdout, stderr=stderr, exit_code=exit_code, timed_out=timed_out)

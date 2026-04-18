from sqlalchemy.orm import Session

from models import crud
from models.models import TutoringSession
from models.schemas import SessionOut


def session_out(db: Session, s: TutoringSession) -> SessionOut:
    student = crud.get_user_by_id(db, s.student_id)
    tutor = crud.get_user_by_id(db, s.tutor_id) if s.tutor_id else None
    return SessionOut(
        id=s.id,
        student_id=s.student_id,
        tutor_id=s.tutor_id,
        status=s.status,
        scheduled_time=s.scheduled_time,
        activated_at=s.activated_at,
        student_name=student.full_name if student else None,
        tutor_name=tutor.full_name if tutor else None,
    )

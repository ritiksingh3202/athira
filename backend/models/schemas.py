from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=1, max_length=255)
    role: Literal["student", "tutor"]


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class SessionCreate(BaseModel):
    scheduled_time: datetime


class SessionOut(BaseModel):
    id: str
    student_id: int
    tutor_id: Optional[int]
    status: str
    scheduled_time: datetime
    activated_at: Optional[datetime] = None
    student_name: Optional[str] = None
    tutor_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ExecuteRequest(BaseModel):
    code: str = Field(max_length=200_000)
    session_id: Optional[str] = None


class ExecuteResponse(BaseModel):
    stdout: str
    stderr: str
    exit_code: int
    timed_out: bool = False

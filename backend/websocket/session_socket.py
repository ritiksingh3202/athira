from __future__ import annotations

import json
from typing import Any, Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from jose import JWTError
from sqlalchemy.orm import Session

from auth.jwt_handler import decode_token
from models import crud
from models.database import SessionLocal
from services.execution import run_python_snippet
from services.graph_service import extract_graph_from_text
from websocket.hub import session_hub

router = APIRouter()


def _get_user_id_from_token(token: str) -> Optional[int]:
    try:
        payload = decode_token(token)
        sub = payload.get("sub")
        if sub is None:
            return None
        return int(sub)
    except (JWTError, ValueError, TypeError):
        return None


@router.websocket("/sessions/{session_id}")
async def session_websocket(websocket: WebSocket, session_id: str, token: str) -> None:
    user_id = _get_user_id_from_token(token)
    if user_id is None:
        await websocket.close(code=4401)
        return

    db: Session = SessionLocal()
    try:
        session = crud.get_session(db, session_id)
        if not session:
            await websocket.close(code=4404)
            return
        if user_id not in (session.student_id, session.tutor_id):
            await websocket.close(code=4403)
            return
        if session.status != "active":
            await websocket.close(code=4409)
            return

        session_hub.load_snapshot_from_db(session_id, session.workspace_snapshot)
        room = await session_hub.connect(session_id, user_id, websocket)

        await websocket.send_json(
            {
                "type": "state_sync",
                "payload": {
                    "code": room.code,
                    "graph": room.graph,
                    "output": room.output,
                    "session_id": session_id,
                    "you": {"id": user_id, "role": "tutor" if user_id == session.tutor_id else "student"},
                },
            }
        )

        while True:
            raw = await websocket.receive_text()
            try:
                msg: dict[str, Any] = json.loads(raw)
            except json.JSONDecodeError:
                continue

            mtype = msg.get("type")
            payload = msg.get("payload") or {}

            if mtype == "join_session":
                await websocket.send_json(
                    {
                        "type": "state_sync",
                        "payload": {
                            "code": room.code,
                            "graph": room.graph,
                            "output": room.output,
                            "session_id": session_id,
                            "you": {
                                "id": user_id,
                                "role": "tutor" if user_id == session.tutor_id else "student",
                            },
                        },
                    }
                )

            elif mtype == "code_update":
                code = payload.get("code")
                if isinstance(code, str) and len(code) <= 400_000:
                    room.code = code
                    await session_hub.broadcast(
                        session_id,
                        {"type": "code_update", "payload": {"code": code, "from_user_id": user_id}},
                        exclude_user=user_id,
                    )

            elif mtype == "typing":
                active = bool(payload.get("active"))
                room.typing[user_id] = active
                await session_hub.broadcast(
                    session_id,
                    {"type": "typing", "payload": {"user_id": user_id, "active": active}},
                    exclude_user=user_id,
                )

            elif mtype == "run_code":
                code = room.code
                stdout, stderr, exit_code, timed_out = run_python_snippet(code)
                parts = []
                if stdout:
                    parts.append(stdout.rstrip())
                if stderr:
                    parts.append(stderr.rstrip())
                if timed_out:
                    parts.append("[timed out]")
                room.output = "\n".join(parts) if parts else "(no output)"
                await session_hub.broadcast(
                    session_id,
                    {
                        "type": "output_update",
                        "payload": {
                            "stdout": stdout,
                            "stderr": stderr,
                            "exit_code": exit_code,
                            "timed_out": timed_out,
                            "combined": room.output,
                            "from_user_id": user_id,
                        },
                    },
                )

            elif mtype == "graph_update":
                text = payload.get("text", "")
                if isinstance(text, str) and len(text) <= 50_000:
                    graph = extract_graph_from_text(text)
                    room.graph = graph
                    await session_hub.broadcast(
                        session_id,
                        {"type": "graph_update", "payload": {"graph": graph, "from_user_id": user_id}},
                    )

            elif mtype == "ping":
                await websocket.send_json({"type": "pong", "payload": {}})

    except WebSocketDisconnect:
        pass
    finally:
        session_hub.disconnect(session_id, user_id)
        db.close()

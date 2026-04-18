from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Any, Optional

from fastapi import WebSocket

DEFAULT_CODE = '''def greet(name: str) -> str:
    return f"Hello, {name}!"

print(greet("Athira"))
'''


@dataclass
class RoomRuntime:
    code: str = DEFAULT_CODE
    graph: dict[str, Any] = field(default_factory=lambda: {"nodes": [], "edges": []})
    output: str = ""
    connections: dict[int, WebSocket] = field(default_factory=dict)
    typing: dict[int, bool] = field(default_factory=dict)


class SessionHub:
    """In-memory session rooms. Safe for a single API process; scale out requires shared pub/sub."""

    def __init__(self) -> None:
        self._rooms: dict[str, RoomRuntime] = {}

    def get_room(self, session_id: str) -> RoomRuntime:
        if session_id not in self._rooms:
            self._rooms[session_id] = RoomRuntime()
        return self._rooms[session_id]

    def update_room_snapshot(self, session_id: str, snapshot: dict[str, Any]) -> None:
        room = self.get_room(session_id)
        if "code" in snapshot and isinstance(snapshot["code"], str):
            room.code = snapshot["code"]
        if "graph" in snapshot and isinstance(snapshot["graph"], dict):
            room.graph = snapshot["graph"]
        if "output" in snapshot and isinstance(snapshot["output"], str):
            room.output = snapshot["output"]

    def load_snapshot_from_db(self, session_id: str, snapshot_json: Optional[str]) -> None:
        if not snapshot_json:
            return
        try:
            data = json.loads(snapshot_json)
            if isinstance(data, dict):
                self.update_room_snapshot(session_id, data)
        except json.JSONDecodeError:
            pass

    async def connect(self, session_id: str, user_id: int, websocket: WebSocket) -> RoomRuntime:
        await websocket.accept()
        room = self.get_room(session_id)
        room.connections[user_id] = websocket
        return room

    def disconnect(self, session_id: str, user_id: int) -> None:
        room = self._rooms.get(session_id)
        if not room:
            return
        room.connections.pop(user_id, None)
        room.typing.pop(user_id, None)
        if not room.connections:
            # keep room state for reconnects
            pass

    async def broadcast(self, session_id: str, message: dict[str, Any], exclude_user: Optional[int] = None) -> None:
        room = self._rooms.get(session_id)
        if not room:
            return
        dead: list[int] = []
        for uid, ws in room.connections.items():
            if exclude_user is not None and uid == exclude_user:
                continue
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(uid)
        for uid in dead:
            room.connections.pop(uid, None)

    async def send_to(self, session_id: str, user_id: int, message: dict[str, Any]) -> None:
        room = self._rooms.get(session_id)
        if not room:
            return
        ws = room.connections.get(user_id)
        if ws:
            await ws.send_json(message)


session_hub = SessionHub()

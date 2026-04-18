# Athira — Low Prep Championship Project

Production-minded MVP for a **dual-pane live tutoring platform**:

- **Left**: video call panel (polished WebRTC-style placeholder)
- **Right**: **Logic Mirror** (shared Monaco Python editor + shared execution output) + **Cognitive Anchor** (live keyword graph via React Flow)

## Architecture (text diagram)

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser (Vite + React + TS + Tailwind)                               │
│  ├─ REST: /api/*  (JWT bearer)                                        │
│  └─ WS:   /ws/sessions/{sessionId}?token=...                          │
└───────────────┬───────────────────────────────────────┬───────────────┘
                │                                       │
                ▼                                       ▼
┌───────────────────────────────┐         ┌────────────────────────────┐
│ FastAPI                       │         │ SQLite (athira.db)         │
│  ├─ auth (JWT)                │◀───────│  users, sessions           │
│  ├─ sessions + execute          │         └────────────────────────────┘
│  └─ websocket session rooms   │
│       ├─ room state (code/graph/output) │
│       ├─ broadcast fan-out      │
│       └─ python runner (timeout)        │
└───────────────────────────────┘
```

## Tech stack

- **Frontend**: Vite + React + TypeScript + Tailwind + Framer Motion + Monaco + `@xyflow/react`
- **Backend**: FastAPI + SQLAlchemy + SQLite + `python-jose` + `passlib[bcrypt]`
- **Realtime**: FastAPI WebSockets (room = `session_id`)

## Local setup

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Defaults:

- SQLite file: `backend/athira.db` (created automatically)
- CORS: `http://localhost:5173` (override via `CORS_ORIGINS` in `.env`)

**Windows / `WinError 10013` on port 8000:** Use another port (e.g. `8001`) and set the same host/port in `frontend/vite.config.ts` under `server.proxy` → `target` for `/api`, `/ws`, and `/health`.

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Recommended local configuration:

- Keep `VITE_API_BASE` empty so the Vite dev server can **proxy** `/api`, `/ws`, and `/health` to `127.0.0.1:8000` (see `frontend/vite.config.ts`).

### Demo flow (2 accounts)

1. Register a **tutor** account.
2. Register a **student** account (different email).
3. Student: **Request session** (pick a time).
4. Tutor: **Accept** the pending request.
5. Both: open **Enter room** and verify:
   - code sync + run output sync
   - transcript → graph updates
   - typing indicator + 60 minute timer

## WebSocket schema

Connection:

- `GET ws://<host>/ws/sessions/{session_id}?token=<jwt>`

Rules:

- Only **active** sessions accept websocket connections.
- Only **session participants** (`student_id` / `tutor_id`) can connect.

### Client → server (JSON text frames)

```jsonc
{ "type": "join_session", "payload": {} }

{ "type": "code_update", "payload": { "code": "print(1)" } }

{ "type": "run_code", "payload": {} }

{ "type": "graph_update", "payload": { "text": "freeform transcript..." } }

{ "type": "typing", "payload": { "active": true } }

{ "type": "ping", "payload": {} }
```

### Server → client

```jsonc
{
  "type": "state_sync",
  "payload": {
    "code": "...",
    "graph": { "nodes": [], "edges": [] },
    "output": "...",
    "session_id": "uuid",
    "you": { "id": 12, "role": "student" }
  }
}

{ "type": "code_update", "payload": { "code": "...", "from_user_id": 12 } }

{
  "type": "output_update",
  "payload": {
    "stdout": "...",
    "stderr": "...",
    "exit_code": 0,
    "timed_out": false,
    "combined": "...",
    "from_user_id": 12
  }
}

{ "type": "graph_update", "payload": { "graph": { "nodes": [], "edges": [] }, "from_user_id": 12 } }

{ "type": "typing", "payload": { "user_id": 12, "active": true } }

{ "type": "pong", "payload": {} }
```

### Sync strategy

- **Room keyed** by `session_id` (in-memory runtime state + optional DB snapshot).
- **Code**: debounced `code_update` broadcasts to peers (sender excluded on the wire to reduce echo).
- **Run**: any participant can `run_code`; server executes the **current room code** and broadcasts `output_update` to everyone.
- **Graph**: `graph_update` runs lightweight keyword extraction server-side and broadcasts updated nodes/edges.

## HTTP API (high level)

- `POST /api/auth/register` → `{ access_token }`
- `POST /api/auth/login` → `{ access_token }`
- `GET /api/auth/me` (auth)
- `POST /api/sessions/request` (student)
- `GET /api/sessions/mine` (student/tutor)
- `GET /api/sessions/requests/pending` (tutor)
- `POST /api/sessions/{session_id}/accept` (tutor)
- `GET /api/sessions/{session_id}` (participant)
- `POST /api/sessions/{session_id}/workspace-snapshot` (participant; persists `{code, graph, output}` JSON)
- `POST /api/execute` (auth; optional `session_id` must be **active** if provided)

## Deployment (Vercel + Render)

### Render (FastAPI)

Optional: this repo includes `render.yaml` with **`numInstances: 1`** because WebSocket room state is in-memory on each process. Raising instance count without Redis (or similar) will split users across isolated rooms.

1. Create a **Web Service** pointing at `athira/backend`.
2. **Build command**: `pip install -r requirements.txt`
3. **Start command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Set environment variables:
   - `JWT_SECRET` (long random)
   - `DATABASE_URL` (can remain sqlite on disk for demos; for real production prefer Postgres)
   - `CORS_ORIGINS` (include your Vercel domain, e.g. `https://your-app.vercel.app`)

### Vercel (Vite)

1. Project root: `athira/frontend`
2. **Build**: `npm run build`
3. **Output**: `dist`
4. Set `VITE_API_BASE` to your Render HTTPS origin, e.g. `https://your-api.onrender.com`

Notes:

- WebSockets require your hosting plan/proxy to support WS upgrades end-to-end.
- If a platform cannot proxy WebSockets reliably, host the frontend and API on the same origin (or use a WS-friendly CDN configuration).

## Safety note (code execution)

`/execute` and websocket `run_code` execute Python in a subprocess with a strict timeout. This is appropriate for a hackathon MVP, but it is **not** a full sandbox.

## Repository layout

```
athira/
  backend/
    main.py
    auth/
    models/
    routes/
    websocket/
    services/
  frontend/
    src/
      pages/
      components/
      hooks/
      services/
```

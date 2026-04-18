from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models.database import get_settings, init_db
from routes import api_router
from websocket.session_socket import router as ws_router

init_db()

app = FastAPI(title="Athira Low Prep Championship API", version="0.1.0")

settings = get_settings()
origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")
app.include_router(ws_router, prefix="/ws")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

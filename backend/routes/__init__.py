from fastapi import APIRouter

from routes import auth_routes, execute_routes, sessions_routes

api_router = APIRouter()
api_router.include_router(auth_routes.router, prefix="/auth", tags=["auth"])
api_router.include_router(sessions_routes.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(execute_routes.router, prefix="/execute", tags=["execute"])

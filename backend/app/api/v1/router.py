from fastapi import APIRouter
from app.api.v1.endpoints import health, entries, voice, handovers, activities

api_router = APIRouter()

api_router.include_router(health.router, prefix="/health", tags=["Health"])
api_router.include_router(entries.router, prefix="/entries", tags=["Operational Memory"])
api_router.include_router(voice.router, prefix="/voice", tags=["Voice Assistant"])
api_router.include_router(handovers.router, prefix="/handovers", tags=["Shift Handover"])
api_router.include_router(activities.router, prefix="/activities", tags=["Activity History"])

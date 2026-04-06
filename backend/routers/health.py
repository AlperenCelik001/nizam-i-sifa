"""
Nizam-i Sifa — Sağlık Kontrolü Endpoint'i
"""

from datetime import datetime

from fastapi import APIRouter

from services.firebase_service import firebase_service
from services.vertex_ai_service import vertex_ai_service

router = APIRouter()

_start_time = datetime.utcnow()


@router.get("/health")
async def health_check():
    """Servis sağlık kontrolü."""
    uptime = (datetime.utcnow() - _start_time).total_seconds()
    return {
        "status": "healthy",
        "uptime_seconds": round(uptime, 1),
        "timestamp": datetime.utcnow().isoformat(),
        "dependencies": {
            "firebase": "connected" if firebase_service._initialized else "not_initialized",
            "vertex_ai": "connected" if vertex_ai_service._initialized else "not_initialized",
        },
    }

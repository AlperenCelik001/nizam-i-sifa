"""
Nizam-i Sifa — FastAPI Backend
================================
Klinik Karar Destek Sistemi (CDSS) API giriş noktası.

Kullanım:
    uvicorn main:app --reload --host 0.0.0.0 --port 8000
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from config import get_settings
from routers import health, reports, patients, alerts, doctor

from services.firebase_service import firebase_service
from services.vertex_ai_service import vertex_ai_service


# ─── Yaşam Döngüsü (Lifespan) ──────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Uygulama başlatma ve kapatma olayları."""
    settings = get_settings()
    print(f"🚀 {settings.app_name} v{settings.app_version} başlatılıyor...")
    print(f"   GCP Projesi  : {settings.gcp_project_id}")
    print(f"   Data Store   : {settings.data_store_id}")
    print(f"   Debug Modu   : {settings.debug}")

    # Firebase Admin SDK başlatma
    try:
        firebase_service.initialize()
    except Exception as e:
        print(f"  ⚠️ Firebase başlatma hatası: {e}")

    # Vertex AI istemci başlatma
    try:
        vertex_ai_service.initialize()
    except Exception as e:
        print(f"  ⚠️ Vertex AI başlatma hatası: {e}")

    yield

    print("🛑 Uygulama kapatılıyor...")


# ─── FastAPI Uygulama Örneği ────────────────────────────────────
settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description=(
        "Nizam-i Sifa — Klinik Karar Destek Sistemi (CDSS) API.\n\n"
        "Hasta semptom raporlarını işler, kritik alarmları değerlendirir "
        "ve Vertex AI destekli analizler sunar."
    ),
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Statik dosyaları servis et (Doktor paneli vb. için)
static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)
app.mount("/static", StaticFiles(directory=static_dir), name="static")


# ─── CORS Middleware ────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Router Kayıtları ──────────────────────────────────────────
app.include_router(
    health.router,
    prefix=settings.api_v1_prefix,
    tags=["Health"],
)

app.include_router(
    reports.router,
    prefix=settings.api_v1_prefix,
    tags=["Reports"],
)

app.include_router(
    patients.router,
    prefix=settings.api_v1_prefix,
    tags=["Patients"],
)

app.include_router(
    alerts.router,
    prefix=settings.api_v1_prefix,
    tags=["Alerts"],
)

app.include_router(
    doctor.router,
    prefix=settings.api_v1_prefix,
    tags=["Doctor/Admin"],
)


# ─── Kök Endpoint ──────────────────────────────────────────────
@app.get("/", tags=["Root"])
async def root():
    """API kök bilgisi."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": f"{settings.api_v1_prefix}/health",
    }

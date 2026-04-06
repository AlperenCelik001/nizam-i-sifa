"""
Nizam-i Sifa — Backend Configuration
======================================
Pydantic Settings ile merkezi yapılandırma yönetimi.
"""

import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Uygulama yapılandırma ayarları."""

    # ─── Uygulama ─────────────────────────────────────────────
    app_name: str = "Nizam-i Sifa API"
    app_version: str = "0.1.0"
    debug: bool = True

    # ─── GCP / Vertex AI ──────────────────────────────────────
    gcp_project_id: str = "nizam-i-sifa"
    gcp_location: str = "global"
    data_store_id: str = "nizam-i-sifa-hafiza-v1"
    vertex_ai_location: str = "us-central1"

    # ─── Firebase ─────────────────────────────────────────────
    firebase_credentials_path: str = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "nizam-i-sifa-firebase-key.json",
    )

    # ─── GCP / Vertex AI Credentials ─────────────────────────
    gcp_credentials_path: str = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "nizam-i-sifa-key.json",
    )

    # ─── API ──────────────────────────────────────────────────
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = ["*"]

    # ─── Sunucu ───────────────────────────────────────────────
    host: str = "0.0.0.0"
    port: int = 8000

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
    }


@lru_cache()
def get_settings() -> Settings:
    """Ayar nesnesini önbelleğe alarak döndürür (singleton)."""
    return Settings()

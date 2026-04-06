"""
Nizam-i Sifa — Test Konfigürasyonu
"""

import sys
import os

# Backend dizinini sys.path'e ekle
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch, MagicMock

from main import app


@pytest.fixture
def client():
    """FastAPI test istemcisi."""
    with TestClient(app) as c:
        yield c


@pytest.fixture
def mock_firebase():
    """Firebase servisini mock'la."""
    with patch("services.firebase_service.firebase_service") as mock:
        mock._initialized = True
        mock.save_report = AsyncMock(return_value=True)
        mock.save_alert = AsyncMock(return_value="mock_alert_id")
        mock.get_patient = AsyncMock(return_value=None)
        mock.get_patient_reports = AsyncMock(return_value=[])
        mock.get_active_alerts = AsyncMock(return_value=[])
        yield mock


@pytest.fixture
def mock_vertex_ai():
    """Vertex AI servisini mock'la."""
    with patch("services.vertex_ai_service.vertex_ai_service") as mock:
        mock._initialized = True
        mock.generate_clinical_insight = AsyncMock(
            return_value="Test klinik değerlendirme: Hasta stabil."
        )
        mock.generate_trend_summary = AsyncMock(
            return_value="Test trend özeti: İyileşme görülüyor."
        )
        yield mock

"""
Nizam-i Sifa — API Endpoint Birim Testleri
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


class TestHealthEndpoint:
    """Health endpoint testleri."""

    def test_health_returns_200(self):
        response = client.get("/api/v1/health")
        assert response.status_code == 200

    def test_health_has_status(self):
        response = client.get("/api/v1/health")
        data = response.json()
        assert data["status"] == "healthy"
        assert "dependencies" in data


class TestReportsEndpoint:
    """Reports endpoint testleri."""

    def test_process_report_success(self):
        """Geçerli rapor 200 dönmeli."""
        payload = {
            "patient_id": "pytest_hasta_001",
            "symptoms": [{"name": "baş ağrısı", "severity": "mild"}],
            "pain_level": 3,
            "side_effects": [],
            "notes": "pytest test raporu",
        }
        response = client.post("/api/v1/reports/process", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["patient_id"] == "pytest_hasta_001"
        assert data["status"] == "processed"
        assert "report_id" in data

    def test_process_report_critical_detected(self):
        """Kritik semptom alarm üretmeli."""
        payload = {
            "patient_id": "pytest_hasta_002",
            "symptoms": [{"name": "nefes darlığı", "severity": "critical"}],
            "pain_level": 9,
            "side_effects": ["yüz şişmesi"],
        }
        response = client.post("/api/v1/reports/process", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert len(data["critical_alerts"]) > 0

    def test_process_report_validation_error(self):
        """Eksik alan 422 hatası vermeli."""
        payload = {"patient_id": "test"}  # symptoms eksik
        response = client.post("/api/v1/reports/process", json=payload)
        assert response.status_code == 422

    def test_process_report_pain_level_range(self):
        """Geçersiz ağrı seviyesi 422 hatası vermeli."""
        payload = {
            "patient_id": "test",
            "symptoms": [{"name": "ağrı", "severity": "mild"}],
            "pain_level": 15,  # max 10
        }
        response = client.post("/api/v1/reports/process", json=payload)
        assert response.status_code == 422


class TestAlertsEndpoint:
    """Alerts endpoint testleri."""

    def test_evaluate_no_critical(self):
        """Kritik olmayan semptomlar alarm ÜRETMEMELI."""
        payload = {
            "patient_id": "pytest_hasta_003",
            "symptoms": [{"name": "baş ağrısı", "severity": "mild"}],
            "pain_level": 2,
            "side_effects": [],
        }
        response = client.post("/api/v1/alerts/evaluate", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["requires_immediate_action"] is False

    def test_evaluate_critical_detected(self):
        """Kritik semptomlar acil müdahale tetiklemeli."""
        payload = {
            "patient_id": "pytest_hasta_004",
            "symptoms": [{"name": "nefes darlığı", "severity": "critical"}],
            "pain_level": 9,
            "side_effects": [],
        }
        response = client.post("/api/v1/alerts/evaluate", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["requires_immediate_action"] is True
        assert len(data["alerts"]) > 0


class TestPatientsEndpoint:
    """Patients endpoint testleri."""

    def test_get_summary_returns_200(self):
        """Hasta özeti 200 dönmeli."""
        response = client.get("/api/v1/patients/test_001/summary")
        assert response.status_code == 200
        data = response.json()
        assert "profile" in data
        assert "recent_reports" in data

    def test_get_trends_returns_200(self):
        """Trend analizi 200 dönmeli."""
        response = client.get("/api/v1/patients/test_001/trends?days=30")
        assert response.status_code == 200
        data = response.json()
        assert data["patient_id"] == "test_001"
        assert data["period_days"] == 30

    def test_get_trends_invalid_days(self):
        """Geçersiz gün aralığı 422 hatası vermeli."""
        response = client.get("/api/v1/patients/test_001/trends?days=3")  # min 7
        assert response.status_code == 422

"""
Nizam-i Sifa — Semptom Raporu Şemaları
"""

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


class SeverityLevel(str, Enum):
    """Şiddet seviyesi."""
    NONE = "none"
    MILD = "mild"          # Hafif
    MODERATE = "moderate"  # Orta
    SEVERE = "severe"      # Şiddetli
    CRITICAL = "critical"  # Kritik


class Symptom(BaseModel):
    """Tek bir semptom kaydı."""
    name: str = Field(..., description="Semptom adı (ör: baş ağrısı, bulantı)")
    severity: SeverityLevel = Field(default=SeverityLevel.MILD, description="Şiddet seviyesi")
    duration_hours: float | None = Field(default=None, description="Süre (saat)")
    notes: str | None = Field(default=None, description="Ek notlar")


class SymptomReportCreate(BaseModel):
    """Yeni semptom raporu giriş modeli."""
    patient_id: str = Field(..., description="Hasta ID")
    doctor_id: str | None = Field(default=None, description="İlacı yazan hekim ID'si")
    medication_name: str | None = Field(default=None, description="Kullanılan ilaç adı")
    symptoms: list[Symptom] = Field(..., min_length=1, description="Semptom listesi")
    pain_level: int = Field(..., ge=0, le=10, description="Ağrı seviyesi (0-10)")
    side_effects: list[str] = Field(default_factory=list, description="İlaç yan etkileri")
    notes: str | None = Field(default=None, description="Hasta notları")
    offline_timestamp: datetime | None = Field(
        default=None,
        description="Çevrimdışı kaydedilme zamanı (varsa)",
    )


class SymptomReportResponse(BaseModel):
    """Semptom raporu işleme yanıtı."""
    report_id: str = Field(..., description="Oluşturulan rapor ID")
    patient_id: str
    status: str = Field(default="processed", description="İşleme durumu")
    critical_alerts: list[dict] = Field(
        default_factory=list,
        description="Tespit edilen kritik alarmlar",
    )
    ai_insight: str | None = Field(
        default=None,
        description="Vertex AI tarafından üretilen klinik değerlendirme",
    )
    processed_at: datetime = Field(default_factory=datetime.utcnow)

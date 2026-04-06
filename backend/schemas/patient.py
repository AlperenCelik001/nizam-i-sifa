"""
Nizam-i Sifa — Hasta Şemaları
"""

from datetime import datetime

from pydantic import BaseModel, Field


class PatientProfile(BaseModel):
    """Hasta profil bilgileri."""
    patient_id: str = Field(..., description="Hasta ID")
    name: str = Field(..., description="Hasta adı")
    age: int = Field(..., ge=0, le=150, description="Yaş")
    gender: str = Field(..., description="Cinsiyet")
    allergies: list[str] = Field(default_factory=list, description="Alerji listesi")
    medications: list[str] = Field(default_factory=list, description="Kullanılan ilaçlar")
    doctor_id: str | None = Field(default=None, description="Atanmış hekim ID")


class ReportSummary(BaseModel):
    """Rapor özet bilgisi."""
    report_id: str
    date: datetime
    pain_level: int
    symptom_count: int
    has_critical_alert: bool = False


class PatientSummaryResponse(BaseModel):
    """Hasta özet yanıtı."""
    profile: PatientProfile
    recent_reports: list[ReportSummary] = Field(
        default_factory=list,
        description="Son semptom raporları",
    )
    active_alerts_count: int = Field(default=0, description="Aktif alarm sayısı")
    last_report_date: datetime | None = Field(default=None, description="Son rapor tarihi")
    overall_status: str = Field(default="stable", description="Genel durum (stable/warning/critical)")


class TrendDataPoint(BaseModel):
    """Trend veri noktası."""
    date: datetime
    pain_level: int
    symptom_count: int
    side_effect_count: int


class TrendAnalysisResponse(BaseModel):
    """Tedavi trend analizi yanıtı."""
    patient_id: str
    period_days: int = Field(default=30, description="Analiz periyodu (gün)")
    data_points: list[TrendDataPoint] = Field(default_factory=list)
    trend_direction: str = Field(
        default="stable",
        description="Trend yönü: improving / stable / worsening",
    )
    ai_summary: str | None = Field(
        default=None,
        description="Vertex AI tarafından üretilen trend özeti",
    )

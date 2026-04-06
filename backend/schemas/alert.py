"""
Nizam-i Sifa — Alarm Şemaları
"""

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


class AlertSeverity(str, Enum):
    """Alarm şiddet seviyesi."""
    INFO = "info"           # Bilgilendirme
    WARNING = "warning"     # Uyarı
    CRITICAL = "critical"   # Kritik — Acil müdahale


class AlertType(str, Enum):
    """Alarm tipi."""
    ALLERGIC_REACTION = "allergic_reaction"      # Alerjik reaksiyon
    SEVERE_PAIN = "severe_pain"                  # Şiddetli ağrı
    DRUG_INTERACTION = "drug_interaction"         # İlaç etkileşimi
    SYMPTOM_ESCALATION = "symptom_escalation"     # Semptom tırmanması
    SIDE_EFFECT = "side_effect"                   # Ciddi yan etki
    VITAL_SIGN_ABNORMAL = "vital_sign_abnormal"   # Anormal vital bulgu


class Alert(BaseModel):
    """Tek bir alarm kaydı."""
    alert_id: str = Field(..., description="Alarm ID")
    alert_type: AlertType
    severity: AlertSeverity
    message: str = Field(..., description="Alarm mesajı (Türkçe)")
    details: dict = Field(default_factory=dict, description="Ek detaylar")
    is_read: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class AlertEvaluationRequest(BaseModel):
    """Alarm değerlendirme isteği."""
    patient_id: str = Field(..., description="Hasta ID")
    symptoms: list[dict] = Field(..., description="Semptom verileri")
    pain_level: int = Field(..., ge=0, le=10)
    side_effects: list[str] = Field(default_factory=list)
    current_medications: list[str] = Field(default_factory=list)
    known_allergies: list[str] = Field(default_factory=list)


class AlertEvaluationResponse(BaseModel):
    """Alarm değerlendirme yanıtı."""
    patient_id: str
    alerts: list[Alert] = Field(default_factory=list)
    requires_immediate_action: bool = Field(
        default=False,
        description="Acil müdahale gerekiyor mu?",
    )
    evaluation_summary: str = Field(
        default="No critical issues detected.",
        description="Değerlendirme özeti",
    )
    evaluated_at: datetime = Field(default_factory=datetime.utcnow)

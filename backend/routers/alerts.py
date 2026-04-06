"""
Nizam-i Sifa — Alarm Endpoint'leri
"""

import uuid
from datetime import datetime

from fastapi import APIRouter

from schemas.alert import (
    Alert,
    AlertEvaluationRequest,
    AlertEvaluationResponse,
    AlertSeverity,
    AlertType,
)
from services.firebase_service import firebase_service
from utils.local_rules import evaluate_critical_symptoms

router = APIRouter()

# ─── Yardımcı: raw_alert → Alert modeli ─────────────────────────
ALERT_TYPE_MAP = {
    "critical_symptom": AlertType.SYMPTOM_ESCALATION,
    "severe_symptom": AlertType.SYMPTOM_ESCALATION,
    "severe_pain": AlertType.SEVERE_PAIN,
    "side_effect": AlertType.SIDE_EFFECT,
    "allergic_reaction": AlertType.ALLERGIC_REACTION,
}

ALERT_SEVERITY_MAP = {
    "critical": AlertSeverity.CRITICAL,
    "warning": AlertSeverity.WARNING,
    "info": AlertSeverity.INFO,
}


def _raw_to_alert(raw: dict) -> Alert:
    """Ham alarm dict'ini Alert modeline dönüştürür."""
    return Alert(
        alert_id=str(uuid.uuid4()),
        alert_type=ALERT_TYPE_MAP.get(raw.get("type", ""), AlertType.SYMPTOM_ESCALATION),
        severity=ALERT_SEVERITY_MAP.get(raw.get("severity", "info"), AlertSeverity.INFO),
        message=raw.get("message", ""),
        details=raw.get("details", {}),
        created_at=datetime.utcnow(),
    )


@router.post("/alerts/evaluate", response_model=AlertEvaluationResponse)
async def evaluate_alerts(request: AlertEvaluationRequest):
    """
    Semptom verilerini değerlendirip alarm üretir.

    Değerlendirme Katmanları:
    1. Yerel Kurallar — Kritik semptom tespiti (hızlı, internet gerektirmez).
    2. Vertex AI — Bağlamsal analiz (ileride entegre edilecek).

    Alerjik reaksiyon, şiddetli ağrı, ilaç etkileşimi gibi
    kritik durumları tespit eder ve hekime bildirim tetikler.
    """
    # ── Yerel kural değerlendirmesi ──
    raw_alerts = evaluate_critical_symptoms(
        symptoms=request.symptoms,
        pain_level=request.pain_level,
        side_effects=request.side_effects,
        known_allergies=request.known_allergies,
        current_medications=request.current_medications,
    )

    # Alert modeline dönüştür
    alerts = [_raw_to_alert(r) for r in raw_alerts]

    requires_action = any(
        a.severity == AlertSeverity.CRITICAL for a in alerts
    )

    # Alarmları Firebase'e kaydet
    for alert in alerts:
        try:
            await firebase_service.save_alert(
                patient_id=request.patient_id,
                alert_data=alert.model_dump(mode="json"),
            )
        except Exception as e:
            print(f"  ⚠️ Alarm kayıt hatası: {e}")

    summary = (
        f"⚠️ {len(alerts)} adet alarm tespit edildi. Acil müdahale GEREKLİ."
        if requires_action
        else f"✅ Değerlendirme tamamlandı. {len(alerts)} bilgilendirme mevcut."
        if alerts
        else "✅ Kritik bulgu tespit edilmedi."
    )

    return AlertEvaluationResponse(
        patient_id=request.patient_id,
        alerts=alerts,
        requires_immediate_action=requires_action,
        evaluation_summary=summary,
        evaluated_at=datetime.utcnow(),
    )

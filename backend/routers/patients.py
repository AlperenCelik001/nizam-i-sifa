"""
Nizam-i Sifa — Hasta Endpoint'leri
"""

from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException, Query

from schemas.patient import (
    PatientProfile,
    PatientSummaryResponse,
    ReportSummary,
    TrendAnalysisResponse,
    TrendDataPoint,
)
from services.firebase_service import firebase_service
from services.vertex_ai_service import vertex_ai_service

router = APIRouter()


@router.get("/patients/{patient_id}/summary", response_model=PatientSummaryResponse)
async def get_patient_summary(patient_id: str):
    """
    Hasta özet bilgisini döndürür.

    Gerekli veriler:
    - Hasta profili (Firebase Firestore)
    - Son raporlar listesi
    - Aktif alarm sayısı
    """
    # Firebase'den hasta profili çek
    patient_data = None
    try:
        patient_data = await firebase_service.get_patient(patient_id)
    except Exception as e:
        print(f"  ⚠️ Firebase hasta çekme hatası: {e}")

    # Hasta bulunamazsa demo veri ile fallback
    if patient_data:
        profile = PatientProfile(
            patient_id=patient_id,
            name=patient_data.get("name", "Bilinmiyor"),
            age=patient_data.get("age", 0),
            gender=patient_data.get("gender", "Bilinmiyor"),
            allergies=patient_data.get("allergies", []),
            medications=patient_data.get("medications", []),
            doctor_id=patient_data.get("doctor_id"),
        )
    else:
        profile = PatientProfile(
            patient_id=patient_id,
            name="Demo Hasta",
            age=45,
            gender="Erkek",
            allergies=["Penisilin"],
            medications=["Metformin 500mg", "Lisinopril 10mg"],
            doctor_id="dr_001",
        )

    # Son raporları Firestore'dan çek
    recent_reports = []
    try:
        raw_reports = await firebase_service.get_patient_reports(patient_id, limit=5)
        for r in raw_reports:
            symptoms = r.get("symptoms", [])
            has_critical = any(
                s.get("severity") in ("severe", "critical")
                for s in symptoms if isinstance(s, dict)
            )
            recent_reports.append(
                ReportSummary(
                    report_id=r.get("report_id", "N/A"),
                    date=datetime.fromisoformat(r["created_at"]) if r.get("created_at") else datetime.utcnow(),
                    pain_level=r.get("pain_level", 0),
                    symptom_count=len(symptoms),
                    has_critical_alert=has_critical,
                )
            )
    except Exception as e:
        print(f"  ⚠️ Firebase rapor çekme hatası: {e}")

    # Aktif alarm sayısı
    active_alerts_count = 0
    try:
        active_alerts = await firebase_service.get_active_alerts(patient_id)
        active_alerts_count = len(active_alerts)
    except Exception as e:
        print(f"  ⚠️ Firebase alarm çekme hatası: {e}")

    # Genel durum hesapla
    overall_status = "stable"
    if active_alerts_count > 0:
        overall_status = "warning"
    if any(r.has_critical_alert for r in recent_reports):
        overall_status = "critical"

    return PatientSummaryResponse(
        profile=profile,
        recent_reports=recent_reports,
        active_alerts_count=active_alerts_count,
        last_report_date=recent_reports[0].date if recent_reports else None,
        overall_status=overall_status,
    )


@router.get("/patients/{patient_id}/trends", response_model=TrendAnalysisResponse)
async def get_patient_trends(
    patient_id: str,
    days: int = Query(default=30, ge=7, le=90, description="Analiz periyodu (gün)"),
):
    """
    Hasta tedavi trend analizini döndürür.

    Zaman serisi verileri:
    - Ağrı seviyesi trendi
    - Semptom sayısı trendi
    - Yan etki sayısı trendi
    """
    # Firestore'dan raporları çek
    data_points = []
    raw_reports = []
    try:
        raw_reports = await firebase_service.get_patient_reports(patient_id, limit=days)
        for r in raw_reports:
            symptoms = r.get("symptoms", [])
            side_effects = r.get("side_effects", [])
            data_points.append(
                TrendDataPoint(
                    date=datetime.fromisoformat(r["created_at"]) if r.get("created_at") else datetime.utcnow(),
                    pain_level=r.get("pain_level", 0),
                    symptom_count=len(symptoms),
                    side_effect_count=len(side_effects),
                )
            )
    except Exception as e:
        print(f"  ⚠️ Firebase trend verisi hatası: {e}")

    # Trend yönünü hesapla
    trend_direction = "stable"
    if len(data_points) >= 2:
        recent_pain = data_points[0].pain_level
        oldest_pain = data_points[-1].pain_level
        if recent_pain < oldest_pain:
            trend_direction = "improving"
        elif recent_pain > oldest_pain:
            trend_direction = "worsening"

    # Vertex AI trend özeti
    ai_summary = None
    try:
        if data_points:
            ai_summary = await vertex_ai_service.generate_trend_summary(
                patient_id=patient_id,
                trend_data=[dp.model_dump() for dp in data_points],
                period_days=days,
            )
    except Exception as e:
        print(f"  ⚠️ Vertex AI trend analizi hatası: {e}")

    return TrendAnalysisResponse(
        patient_id=patient_id,
        period_days=days,
        data_points=data_points,
        trend_direction=trend_direction,
        ai_summary=ai_summary,
    )

@router.post("/patients/{patient_id}/prescriptions", response_model=dict)
async def add_patient_prescription(patient_id: str, prescription: dict):
    """
    Hastaya yeni bir ilaç/reçete atar.
    Not: prescription argümanını dict yerine PrescriptionCreate şeması yapabilirsiniz 
    fakat circular import / hızlı test için dict bırakıldı.
    """
    try:
        prescription_id = await firebase_service.create_prescription(
            patient_id,
            prescription
        )
        return {"status": "success", "prescription_id": prescription_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/patients/{patient_id}/prescriptions", response_model=list[dict])
async def get_patient_prescriptions(patient_id: str):
    """
    Hastanın aktif ilaç/reçete listesini getirir.
    """
    try:
        prescriptions = await firebase_service.get_patient_prescriptions(patient_id)
        return prescriptions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/patients/{patient_id}/appointments")
async def get_patient_appointments_list(patient_id: str):
    """
    Hastanın randevularını getirir (Mobile App için).
    """
    try:
        appointments = await firebase_service.get_patient_appointments(patient_id)
        return appointments
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/patients/{patient_id}/appointments")
async def create_patient_appointment(patient_id: str, payload: dict):
    """
    Hasta tarafından yeni randevu oluşturulur (Mobile App için).
    Beklenen payload: { "doctor_id": "...", "date": "...", "notes": "..." }
    """
    try:
        doctor_id = payload.get("doctor_id")
        if not doctor_id:
            raise HTTPException(status_code=400, detail="doctor_id zorunludur.")
            
        appointment_id = await firebase_service.create_appointment(
            patient_id, 
            doctor_id, 
            payload
        )
        return {"status": "success", "appointment_id": appointment_id}
    except ValueError as ve:
        raise HTTPException(status_code=403, detail=str(ve)) # Ban durumu için 403 Forbidden çeviriyoruz
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/patients/{patient_id}/appointments/{appointment_id}")
async def cancel_patient_appointment(patient_id: str, appointment_id: str):
    """
    Hastanın kendi randevusunu iptal etmesini sağlar.
    """
    try:
        # Randevunun bu hastaya ait olduğunu doğrulamak için önce çekiyoruz
        db = firebase_service.db
        doc_ref = db.collection("appointments").document(appointment_id)
        doc = await firebase_service._run_sync(doc_ref.get)
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Randevu bulunamadı.")
            
        data = doc.to_dict()
        if data.get("patient_id") != patient_id:
            raise HTTPException(status_code=403, detail="Bu randevuyu iptal etme yetkiniz yok.")
            
        # Statusu "cancelled" yap
        await firebase_service.update_appointment_status(appointment_id, "cancelled")
        
        return {"status": "success", "message": "Randevu başarıyla iptal edildi."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

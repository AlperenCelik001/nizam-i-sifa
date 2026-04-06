"""
Nizam-i Sifa — Semptom Raporu Endpoint'leri
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException

from schemas.report import SymptomReportCreate, SymptomReportResponse
from services.firebase_service import firebase_service
from services.vertex_ai_service import vertex_ai_service
from utils.local_rules import evaluate_critical_symptoms

router = APIRouter()


@router.post("/reports/process", response_model=SymptomReportResponse)
async def process_report(report: SymptomReportCreate):
    """
    Yeni semptom raporunu işler.

    İşlem Akışı:
    1. Raporu doğrula (Pydantic otomatik yapar).
    2. Yerel kritik kuralları çalıştır (alarm tespiti).
    3. Firebase Firestore'a kaydet.
    4. SIDER veri tabanından ilaç yan etkilerini çek.
    5. Vertex AI'dan SIDER destekli klinik değerlendirme al.
    6. Sonuçları döndür.
    """
    report_id = str(uuid.uuid4())

    # ── Adım 2: Yerel kritik kural kontrolü ──
    critical_alerts = evaluate_critical_symptoms(
        symptoms=[s.model_dump() for s in report.symptoms],
        pain_level=report.pain_level,
        side_effects=report.side_effects,
    )

    # ── Adım 3: Firebase'e kaydet ──
    report_dict = report.model_dump()
    # Symptom nesnelerini dict'e dönüştür
    report_dict["symptoms"] = [s.model_dump() for s in report.symptoms]
    # offline_timestamp'i string'e dönüştür (Firestore uyumu)
    if report_dict.get("offline_timestamp"):
        report_dict["offline_timestamp"] = report_dict["offline_timestamp"].isoformat()

    try:
        await firebase_service.save_report(
            patient_id=report.patient_id,
            report_id=report_id,
            report_data=report_dict,
        )
    except Exception as e:
        print(f"  ⚠️ Firebase kayıt hatası: {e}")

    # ── Kritik alarm varsa Firebase'e alarm kaydı yaz ──
    for alert in critical_alerts:
        try:
            await firebase_service.save_alert(
                patient_id=report.patient_id,
                alert_data=alert,
            )
        except Exception as e:
            print(f"  ⚠️ Alarm kayıt hatası: {e}")

    # ── Adım 4: SIDER ilaç yan etki verisini çek ──
    sider_data = None
    medication_name = report.medication_name or _extract_medication_name(report.side_effects)
    if medication_name:
        try:
            sider_data = await firebase_service.get_medication_side_effects(
                drug_name=medication_name
            )
            if sider_data:
                print(f"  💊 SIDER verisi bulundu: {sider_data.get('drug_name')} "
                      f"({sider_data.get('total_side_effects', 0)} yan etki)")
            else:
                print(f"  ℹ️ SIDER verisi bulunamadı: {medication_name}")

            # ── ÖĞRENME: Yan etki veri tabanını güncelle ──
            await firebase_service.update_medication_knowledge(
                drug_name=medication_name,
                reported_effects=report.side_effects
            )
        except Exception as e:
            print(f"  ⚠️ SIDER veri çekme / öğrenme hatası: {e}")

    # ── Adım 5: Vertex AI çıkarımı (SIDER entegreli) ──
    ai_insight = None
    try:
        # Hasta geçmişini Firestore'dan çek
        patient_history = await firebase_service.get_patient_reports(
            patient_id=report.patient_id, limit=10
        )
        ai_insight = await vertex_ai_service.generate_clinical_insight(
            patient_id=report.patient_id,
            report_data=report_dict,
            patient_history=patient_history,
            sider_data=sider_data,
        )
    except Exception as e:
        import traceback
        print(f"  ⚠️ Vertex AI çıkarım hatası: {e}")
        traceback.print_exc()

    return SymptomReportResponse(
        report_id=report_id,
        patient_id=report.patient_id,
        status="processed",
        critical_alerts=critical_alerts,
        ai_insight=ai_insight,
        processed_at=datetime.utcnow(),
    )


def _extract_medication_name(side_effects: list[str]) -> str | None:
    """
    Mobil uygulamadan gelen side_effects listesinden ilaç adını çıkarır.

    Mobil uygulama "İlaç: {ilaç_adı}" formatında gönderir.
    ASCII alternatifi: "Ilac: {ilaç_adı}"
    """
    prefixes = ["İlaç:", "Ilac:", "ilac:", "ilaç:", "Drug:", "drug:"]
    for item in side_effects:
        if isinstance(item, str):
            for prefix in prefixes:
                if item.startswith(prefix):
                    name = item[len(prefix):].strip()
                    if name:
                        return name
            # Prefix yoksa, sadece ilaç adı olarak dene
            if item.strip() and not item.startswith(("Semptom", "Yan")):
                return item.strip()
    return None

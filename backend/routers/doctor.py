"""
Nizam-i Sifa — Doktor / Admin Paneli Endpoint'leri
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from services.firebase_service import firebase_service
from services.vertex_ai_service import vertex_ai_service
from pydantic import BaseModel
from datetime import datetime

router = APIRouter()

class PatientSummaryResponse(BaseModel):
    patient_id: str
    patient_name: str
    trend_summary: Optional[str] = None
    healing_score: int
    last_report_date: Optional[str] = None
    active_alerts_count: int

@router.get("/doctors", response_model=List[dict])
async def get_all_doctors_public():
    """
    Tüm doktorların genel listesini getirir.
    Mobile App hekim arama ekranı için.
    """
    try:
        doctors = await firebase_service.get_all_doctors()
        return doctors
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/patients", response_model=List[PatientSummaryResponse])
async def get_all_patients():
    """
    Doktor için tüm hastaların özet listesini getirir.
    """
    try:
        # Not: Gerçek uygulamada doktorun yetkili olduğu hastalar filtrelenmeli
        # Şimdilik basitleştirilmiş bir liste dönüyoruz
        # FirebaseService'e get_all_patients eklenmediği için dummy/simüle veri kullanacağız
        # Ancak yapı hazır.
        return [] 
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/patient/{patient_id}/summary")
async def get_patient_summary(patient_id: str):
    """
    Belirli bir hasta için Gemini destekli trend özeti üretir.
    """
    try:
        # Raporları çek
        reports = await firebase_service.get_patient_reports(patient_id, limit=20)
        if not reports:
            return {
                "patient_id": patient_id,
                "reports_count": 0,
                "summary": "Bu hasta için henüz sisteme kaydedilmiş bir ağrı veya semptom bildirimi bulunmuyor. Düzenli hasta bildirimleri başladığında, Gemini burada iyileşme trendlerini analiz edecektir.",
                "last_report": None
            }
        trend_data = []
        for r in reports:
            trend_data.append({
                "date": r.get("created_at"),
                "pain_level": r.get("pain_level", 0),
                "symptom_count": len(r.get("symptoms", [])),
                "side_effect_count": len(r.get("side_effects", [])),
            })

        # Gemini'den özet al
        summary = await vertex_ai_service.generate_trend_summary(
            patient_id=patient_id,
            trend_data=trend_data
        )

        return {
            "patient_id": patient_id,
            "reports_count": len(reports),
            "summary": summary,
            "last_report": reports[0] if reports else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/medication-stats")
async def get_medication_stats():
    """
    SIDER veri tabanındaki ilaçların istatistiklerini getirir (Admin).
    """
    try:
        meds = await firebase_service.get_all_medications()
        return meds
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/{doctor_id}/reports", response_model=List[dict])
async def get_doctor_reports(doctor_id: str, limit: int = Query(50)):
    """
    Belirli bir doktorun reçete yazdığı hastaların yolladığı semptom raporlarını getirir.
    """
    try:
        reports = await firebase_service.get_doctor_reports(doctor_id, limit)
        return reports
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class DoctorLoginRequest(BaseModel):
    email: str
    password: str

@router.post("/doctor/login")
async def login_doctor(req: DoctorLoginRequest):
    """
    Doktor girişi yapar.
    """
    try:
        doctor_data = await firebase_service.verify_doctor(req.email, req.password)
        if not doctor_data:
            raise HTTPException(status_code=401, detail="Geçersiz e-posta veya şifre")
        return {"status": "success", "doctor": doctor_data}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class DoctorRegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    specialty: Optional[str] = "Bulunmuyor"

@router.post("/doctor/register")
async def register_doctor(req: DoctorRegisterRequest):
    """
    Yeni bir doktor kaydı oluşturur.
    """
    try:
        doctor_id = await firebase_service.register_doctor({
            "name": req.name,
            "email": req.email,
            "password": req.password,
            "specialty": req.specialty
        })
        return {"status": "success", "doctor_id": doctor_id}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/{doctor_id}/patients", response_model=List[dict])
async def get_doctor_patients_list(doctor_id: str):
    """
    Doktora atanmış hastaları listeler.
    """
    try:
        patients = await firebase_service.get_doctor_patients(doctor_id)
        return patients
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/doctor/{doctor_id}/patients")
async def create_doctor_patient(doctor_id: str, patient_data: dict):
    """
    Doktor tarafından yeni bir hasta kaydı oluşturur.
    patient_data içinde name, email, tc, vb. olmalı.
    """
    try:
        # Rastgele bir ID oluştur veya TC gibi bir şey kullan
        import uuid
        patient_id = patient_data.get("patient_id") or str(uuid.uuid4())
        patient_data["doctor_id"] = doctor_id
        
        await firebase_service.create_patient(patient_id, patient_data)
        return {"status": "success", "patient_id": patient_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/patient/{patient_id}/reports", response_model=List[dict])
async def get_all_patient_reports_for_doctor(patient_id: str, limit: int = Query(100)):
    """
    Belirli bir hastanın tüm raporlarını listeler.
    """
    try:
        reports = await firebase_service.get_patient_reports(patient_id, limit)
        return reports
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.get("/doctor/patient/{patient_id}/treatment-analysis")
async def get_treatment_analysis(patient_id: str):
    """
    Hastanın reçete uyumu ve tedavi başarısını analiz eder.
    """
    try:
        # 1. Raporları çek
        reports = await firebase_service.get_patient_reports(patient_id, limit=20)
        # 2. Reçeteleri çek
        prescriptions = await firebase_service.get_patient_prescriptions(patient_id)
        
        # Trend verisi hazırla
        trend_data = []
        for r in reports:
            trend_data.append({
                "date": r.get("created_at"),
                "pain_level": r.get("pain_level", 0),
                "symptoms": [s.get("name") if isinstance(s, dict) else s for s in r.get("symptoms", [])]
            })

        # Gemini Analizi
        analysis = await vertex_ai_service.analyze_treatment_success(
            patient_id=patient_id,
            trend_data=trend_data,
            prescriptions=prescriptions
        )

        return {
            "patient_id": patient_id,
            "analysis": analysis,
            "trends": trend_data,
            "reports_analyzed": len(reports),
            "prescriptions_active": len(prescriptions)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/patient/{patient_id}/suggest-medications")
async def get_medication_suggestions(patient_id: str):
    """
    Belirli bir hasta için geçmiş raporlar ve aktif reçeteleri baz alarak 2 adet yapay zeka ilaç önerisi getirir.
    """
    try:
        # 1. Raporları çek (Son 5)
        reports = await firebase_service.get_patient_reports(patient_id, limit=5)
        
        # 2. Reçeteleri çek 
        prescriptions = await firebase_service.get_patient_prescriptions(patient_id)
        
        # 3. Gemini Önerisi
        suggestion = await vertex_ai_service.suggest_medications(
            patient_id=patient_id,
            patient_history=reports,
            active_prescriptions=prescriptions
        )
        
        if not suggestion:
            return {"suggestion": "Şu an için uygun bir AI önerisi oluşturulamadı."}
            
        return {"patient_id": patient_id, "suggestion": suggestion}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/search-patients")
async def search_patients_globally(q: str = Query(..., min_length=2)):
    """
    Tüm sistemdeki hastaları isim veya e-posta ile arar.
    """
    try:
        results = await firebase_service.search_all_patients(q)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@router.post("/doctor/{doctor_id}/link-patient/{patient_id}")
async def link_patient_to_doctor(doctor_id: str, patient_id: str):
    """
    Sistemde (users veya patients) kayıtlı bir hastayı doktora bağlar.
    """
    try:
        # Patients koleksiyonunda dokümanı bul veya oluştur, doctor_id'yi güncelle
        db = firebase_service.db
        patient_ref = db.collection("patients").document(patient_id)
        user_ref = db.collection("users").document(patient_id)
        
        doc_data = await firebase_service._run_sync(patient_ref.get)
        user_data = await firebase_service._run_sync(user_ref.get)
        
        if not doc_data.exists and not user_data.exists:
            raise HTTPException(status_code=404, detail="Hasta bulunamadı.")
            
        update_data = {"doctor_id": doctor_id, "updated_at": datetime.utcnow().isoformat()}
        
        if doc_data.exists:
            await firebase_service._run_sync(patient_ref.update, update_data)
        elif user_data.exists:
            # Users'da var ama Patients'da yoksa, Patients'a taşı/kopyala
            u_data = user_data.to_dict()
            new_patient_data = {
                "name": f"{u_data.get('firstName', '')} {u_data.get('lastName', '')}".strip() or u_data.get("email"),
                "email": u_data.get("email"),
                "doctor_id": doctor_id,
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat()
            }
            await firebase_service._run_sync(patient_ref.set, new_patient_data)
            
        return {"status": "success", "message": "Hasta başarıyla listenize eklendi."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/doctor/patient/{patient_id}/reset-password")
async def reset_patient_password(patient_id: str, payload: dict):
    """
    Hastanın mobil uygulama şifresini (dummy auth için) günceller.
    Gerçek Auth'da bu şifre sıfırlama e-postası tetikler.
    """
    try:
        new_password = payload.get("password")
        if not new_password:
            raise HTTPException(status_code=400, detail="Yeni şifre gerekli.")
            
        # Bu proje kapsamında Users koleksiyonunda password alanı tutuluyor (basitlik için)
        user_ref = firebase_service.db.collection("users").document(patient_id)
        await firebase_service._run_sync(user_ref.update, {"password": new_password})
        
        return {"status": "success", "message": "Şifre başarıyla güncellendi."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/{doctor_id}/appointments")
async def get_appointments(doctor_id: str):
    """
    Doktorun randevularını getirir.
    """
    try:
        appointments = await firebase_service.get_doctor_appointments(doctor_id)
        return appointments
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/doctor/appointment/{appointment_id}/status")
async def update_appointment_status(appointment_id: str, payload: dict):
    """
    Randevu durumunu günceller (came, no_show, cancelled, vb.).
    """
    try:
        status = payload.get("status")
        if not status:
            raise HTTPException(status_code=400, detail="Statü belirtilmeli.")
        
        await firebase_service.update_appointment_status(appointment_id, status)
        return {"status": "success", "message": "Randevu güncellendi."}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/doctor/{doctor_id}/availability")
async def get_doctor_availability(doctor_id: str, date: str = Query(..., description="YYYY-MM-DD formatında tarih")):
    """
    Doktorun belirli bir tarihteki boş ve dolu randevu saatlerini 20 dakikalık periyotlarla döndürür.
    08:00 ile 18:00 arası çalışır.
    """
    try:
        # DB'den o güne ait randevuları çek ("pending" veya "came" durumundakiler hesaplanır)
        appointments = await firebase_service.get_doctor_availability_by_date(doctor_id, date)
        
        # Sadece saat:dakika kısmını array olarak dönelim (örn: ["09:00", "13:40"])
        occupied_times = set()
        for apt in appointments:
            dt_str = apt.get("date")
            if dt_str:
                try:
                    # ISO format parse (Örn: "2026-03-10T14:20:00...")
                    time_part = dt_str.split("T")[1][:5] # "14:20"
                    occupied_times.add(time_part)
                except:
                    pass
        
        # 08:00 - 18:00 arası 20 dakikalık slotları üret
        slots = []
        for hour in range(8, 18):
            for minute in (0, 20, 40):
                time_str = f"{hour:02d}:{minute:02d}"
                slots.append({
                    "time": time_str,
                    "is_occupied": time_str in occupied_times
                })

        return {
            "doctor_id": doctor_id, 
            "date": date, 
            "slots": slots
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


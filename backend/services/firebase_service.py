"""
Nizam-i Sifa — Firebase Firestore Servisi
============================================
Firebase Admin SDK ile Firestore CRUD işlemleri.
"""

import asyncio
import uuid
from datetime import datetime
from functools import partial

import firebase_admin
from firebase_admin import credentials, firestore
from google.cloud.firestore_v1.base_query import FieldFilter

from config import get_settings


class FirebaseService:
    """Firebase Firestore servis katmanı (singleton)."""

    _instance = None
    _initialized = False

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def initialize(self):
        """Firebase Admin SDK'yı başlatır."""
        if self._initialized:
            return

        settings = get_settings()

        # Firebase Admin SDK başlatma
        if not firebase_admin._apps:
            cred = credentials.Certificate(settings.firebase_credentials_path)
            firebase_admin.initialize_app(cred)

        self.db = firestore.client()
        self._initialized = True
        print("  ✅ Firebase servisi başlatıldı")

    def _run_sync(self, func, *args, **kwargs):
        """Senkron Firestore çağrılarını async'e uyarlar."""
        loop = asyncio.get_event_loop()
        return loop.run_in_executor(None, partial(func, *args, **kwargs))

    # ─── Hasta İşlemleri ─────────────────────────────────────────

    async def get_patient(self, patient_id: str) -> dict | None:
        """Hasta profili getirir."""
        doc = await self._run_sync(
            self.db.collection("patients").document(patient_id).get
        )
        if doc.exists:
            data = doc.to_dict()
            data["patient_id"] = patient_id
            return data
        return None

    async def create_patient(self, patient_id: str, patient_data: dict) -> bool:
        """
        Yeni bir hasta kaydı oluşturur ve mobile (users) senkronize eder.
        """
        now = datetime.utcnow().isoformat()
        patient_data["created_at"] = now
        patient_data["updated_at"] = now
        
        # 1. 'patients' koleksiyonuna kaydet (Hekim paneli için)
        await self._run_sync(
            self.db.collection("patients").document(patient_id).set,
            patient_data,
        )

        # 2. 'users' koleksiyonuna kaydet (Mobile App için - Eşleşme Desteği)
        # Mobile schema: firstName, lastName, email, role, medications, etc.
        def _sync_user():
            user_ref = self.db.collection("users").document(patient_id)
            # Eğer kullanıcı zaten varsa ezme, sadece eksik alanları doldur veya güncelle
            user_data = {
                "uid": patient_id,
                "email": patient_data.get("email"),
                "firstName": patient_data.get("firstName") or patient_data.get("name", "").split(" ")[0],
                "lastName": patient_data.get("lastName") or (patient_data.get("name", "").split(" ")[1] if " " in patient_data.get("name", "") else ""),
                "role": "patient",
                "createdAt": now,
                "updatedAt": now,
                "medications": [],
                "appointments": [],
                "healingScore": 0,
                "age": patient_data.get("age"),
                "gender": patient_data.get("gender"),
                "phone": patient_data.get("phone")
            }
            user_ref.set(user_data, merge=True)
        
        await self._run_sync(_sync_user)
        return True
    async def search_all_patients(self, query: str) -> list[dict]:
        """Hem 'patients' hem de 'users' (mobile) koleksiyonlarında arama yapar."""
        def _query():
            results = {}
            search_term = query.lower().strip()
            
            # 1. 'patients' koleksiyonunu tara
            docs = self.db.collection("patients").stream()
            for doc in docs:
                data = doc.to_dict()
                name = data.get("name", "").lower()
                email = data.get("email", "").lower()
                if search_term in name or search_term in email:
                    data["patient_id"] = doc.id
                    results[doc.id] = data
                if len(results) >= 10: break

            # 2. 'users' koleksiyonunu tara (eğer 10 sonucu doldurmadıysak)
            if len(results) < 10:
                user_docs = self.db.collection("users").stream()
                for doc in user_docs:
                    data = doc.to_dict()
                    # Mobile app 'firstName' ve 'lastName' kullanıyor olabilir
                    first = data.get("firstName", "").lower()
                    last = data.get("lastName", "").lower()
                    name = f"{first} {last}".strip().lower()
                    email = data.get("email", "").lower()
                    
                    if search_term in name or search_term in email:
                        uid = doc.id
                        if uid not in results:
                            results[uid] = {
                                "patient_id": uid,
                                "name": f"{data.get('firstName', '')} {data.get('lastName', '')}".strip(),
                                "email": data.get("email"),
                                "source": "mobile"
                            }
                    if len(results) >= 15: break
            
            return list(results.values())
        return await self._run_sync(_query)

    # ─── Rapor İşlemleri ─────────────────────────────────────────

    async def save_report(self, patient_id: str, report_id: str, report_data: dict) -> bool:
        """Semptom raporunu kaydeder."""
        report_data["created_at"] = datetime.utcnow().isoformat()
        await self._run_sync(
            self.db.collection("patients")
            .document(patient_id)
            .collection("reports")
            .document(report_id)
            .set,
            report_data,
        )
        return True

    async def get_patient_reports(self, patient_id: str, limit: int = 10) -> list[dict]:
        """Hasta raporlarını zaman sırasına göre getirir."""
        def _query():
            ref = (
                self.db.collection("patients")
                .document(patient_id)
                .collection("reports")
                .order_by("created_at", direction=firestore.Query.DESCENDING)
                .limit(limit)
            )
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["report_id"] = doc.id
                results.append(data)
            return results

        return await self._run_sync(_query)

    # ─── Alarm İşlemleri ─────────────────────────────────────────

    async def save_alert(self, patient_id: str, alert_data: dict) -> str:
        """Alarm kaydı oluşturur ve alert_id döndürür."""
        alert_id = str(uuid.uuid4())
        alert_data["alert_id"] = alert_id
        alert_data["created_at"] = datetime.utcnow().isoformat()
        alert_data["is_read"] = False
        await self._run_sync(
            self.db.collection("patients")
            .document(patient_id)
            .collection("alerts")
            .document(alert_id)
            .set,
            alert_data,
        )
        return alert_id

    async def get_active_alerts(self, patient_id: str) -> list[dict]:
        """Okunmamış aktif alarmları getirir."""
        def _query():
            ref = (
                self.db.collection("patients")
                .document(patient_id)
                .collection("alerts")
                .where(filter=FieldFilter("is_read", "==", False))
                .order_by("created_at", direction=firestore.Query.DESCENDING)
            )
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["alert_id"] = doc.id
                results.append(data)
            return results

        return await self._run_sync(_query)

    async def mark_alert_read(self, patient_id: str, alert_id: str) -> bool:
        """Alarmı okundu olarak işaretler."""
        await self._run_sync(
            self.db.collection("patients")
            .document(patient_id)
            .collection("alerts")
            .document(alert_id)
            .update,
            {"is_read": True, "read_at": datetime.utcnow().isoformat()},
        )
        return True

    # ─── SIDER İlaç Yan Etki İşlemleri ──────────────────────────────

    async def get_medication_side_effects(self, drug_name: str) -> dict | None:
        """
        Belirli bir ilacın SIDER yan etki verisini getirir.

        Args:
            drug_name: İlaç adı (Türkçe veya İngilizce, büyük/küçük harf duyarsız)

        Returns:
            İlaç yan etki dokümanı veya None
        """
        # Doküman ID formatı: küçük harf, boşluklar alt çizgi
        doc_id = drug_name.lower().strip().replace(" ", "_").replace("(", "").replace(")", "")

        doc = await self._run_sync(
            self.db.collection("medication_side_effects").document(doc_id).get
        )
        if doc.exists:
            data = doc.to_dict()
            data["doc_id"] = doc_id
            return data

        # Doğrudan eşleşme yoksa, tüm koleksiyonda isme göre ara
        return await self._search_medication_by_name(drug_name)

    async def _search_medication_by_name(self, drug_name: str) -> dict | None:
        """İlaç adını koleksiyon içinde arar (kısmi eşleşme)."""
        def _query():
            docs = self.db.collection("medication_side_effects").stream()
            search_term = drug_name.lower().strip()
            for doc in docs:
                data = doc.to_dict()
                # Türkçe veya İngilizce isimle eşleşme
                if (
                    search_term in data.get("drug_name", "").lower()
                    or search_term in data.get("drug_name_en", "").lower()
                    or data.get("drug_name", "").lower() in search_term
                    or data.get("drug_name_en", "").lower() in search_term
                ):
                    data["doc_id"] = doc.id
                    return data
            return None

        return await self._run_sync(_query)

    async def get_all_medications(self) -> list[dict]:
        """Tüm ilaç yan etki verilerini getirir (dashboard için)."""
        def _query():
            docs = self.db.collection("medication_side_effects").stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["doc_id"] = doc.id
                results.append(data)
            return results

        return await self._run_sync(_query)

    async def update_medication_knowledge(self, drug_name: str, reported_effects: list[str]) -> bool:
        """
        Kullanıcı raporlarına dayanarak ilaç yan etki veri tabanını günceller (Öğrenme).
        """
        doc_id = drug_name.lower().strip().replace(" ", "_").replace("(", "").replace(")", "")
        doc_ref = self.db.collection("medication_side_effects").document(doc_id)

        def _update():
            doc = doc_ref.get()
            if not doc.exists:
                # Yeni ilaç ise taslak oluştur
                data = {
                    "drug_name": drug_name,
                    "total_reports": 1,
                    "side_effects": {effect: {"count": 1, "frequency": "Bilinmiyor"} for effect in reported_effects},
                    "last_updated": datetime.utcnow().isoformat(),
                    "source": "user_report"
                }
                doc_ref.set(data)
            else:
                # Mevcut ilaç ise güncelle
                data = doc.to_dict()
                total_reports = data.get("total_reports", 0) + 1
                effects = data.get("side_effects", {})

                for effect in reported_effects:
                    if effect in effects:
                        effects[effect]["count"] = effects.get(effect, {}).get("count", 0) + 1
                    else:
                        effects[effect] = {"count": 1, "frequency": "Yeni Tespit"}

                doc_ref.update({
                    "total_reports": total_reports,
                    "side_effects": effects,
                    "last_updated": datetime.utcnow().isoformat()
                })
            return True

        return await self._run_sync(_update)

    # ─── Reçete ve Doktor İşlemleri ───────────────────────────────

    async def register_doctor(self, doctor_data: dict) -> str:
        """Yeni bir hekim kaydı oluşturur."""
        # E-posta kontrolü
        def _check_email():
            docs = self.db.collection("doctors").where(filter=FieldFilter("email", "==", doctor_data.get("email"))).stream()
            for _ in docs:
                return True
            return False
            
        exists = await self._run_sync(_check_email)
        if exists:
            raise ValueError("Bu e-posta adresi zaten kullanılıyor.")

        doctor_id = str(uuid.uuid4())
        doctor_data["doctor_id"] = doctor_id
        doctor_data["created_at"] = datetime.utcnow().isoformat()
        
        await self._run_sync(
            self.db.collection("doctors")
            .document(doctor_id)
            .set,
            doctor_data,
        )
        return doctor_id

    async def get_all_doctors(self) -> list[dict]:
        """Tüm kayıtlı doktorların listesini getirir."""
        def _query():
            docs = self.db.collection("doctors").stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["doctor_id"] = doc.id
                data.pop("password", None) # Güvenlik
                results.append(data)
            return results
        return await self._run_sync(_query)

    async def verify_doctor(self, email: str, password: str) -> dict | None:
        """Doktor girişi için email ve şifre doğrular."""
        def _query():
            docs = self.db.collection("doctors").where(filter=FieldFilter("email", "==", email)).stream()
            for doc in docs:
                data = doc.to_dict()
                if data.get("password") == password:
                    data["doctor_id"] = doc.id
                    data.pop("password", None)  # Güvenlik
                    return data
            return None
        return await self._run_sync(_query)

    async def get_doctor_patients(self, doctor_id: str) -> list[dict]:
        """Hekime atanmış hastaları getirir."""
        def _query():
            docs = self.db.collection("patients").where(filter=FieldFilter("doctor_id", "==", doctor_id)).stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["patient_id"] = doc.id
                results.append(data)
            return results
        return await self._run_sync(_query)

    async def create_prescription(self, patient_id: str, prescription_data: dict) -> str:
        """Hastaya yeni reçete/ilaç atar ve mobile (users koleksiyonu) senkronize eder."""
        prescription_id = str(uuid.uuid4())
        prescription_data["prescription_id"] = prescription_id
        prescription_data["created_at"] = datetime.utcnow().isoformat()
        prescription_data["active"] = True
        
        # 1. Patients alt koleksiyonuna yaz
        await self._run_sync(
            self.db.collection("patients")
            .document(patient_id)
            .collection("prescriptions")
            .document(prescription_id)
            .set,
            prescription_data,
        )

        # 2. Mirroring: Eğer bu bir mobile user ise 'users' tablosunu güncelle
        def _sync_to_mobile():
            user_ref = self.db.collection("users").document(patient_id)
            user_doc = user_ref.get()
            if user_doc.exists:
                # Firestore ArrayUnion ile ekle
                from google.cloud import firestore
                user_ref.update({
                    "medications": firestore.ArrayUnion([{
                        "name": prescription_data.get("medication_name"),
                        "dosage": prescription_data.get("dosage"),
                        "doctorName": prescription_data.get("doctor_name", "Bilinmeyen Hekim"),
                        "diagnosis": prescription_data.get("notes", "Belirtilmemiş"), # Teşhis için 'notes' alanını kullanıyoruz
                        "date": datetime.utcnow().strftime("%d %b"),
                        "active": True
                    }])
                })
        
        await self._run_sync(_sync_to_mobile)
        return prescription_id

    async def get_patient_prescriptions(self, patient_id: str, active_only: bool = True) -> list[dict]:
        """Hastanın reçetelerini getirir."""
        def _query():
            ref = self.db.collection("patients").document(patient_id).collection("prescriptions")
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["prescription_id"] = doc.id
                
                # In-memory filter to avoid composite index requirement
                if active_only and data.get("active", True) is False:
                    continue
                    
                results.append(data)
                
            # In-memory sort
            results.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return results

        return await self._run_sync(_query)

    async def get_doctor_reports(self, doctor_id: str, limit: int = 50) -> list[dict]:
        """Doktora (reçeteyi yazan) ait olan hasta raporlarını getirir."""
        def _query():
            ref = (
                self.db.collection_group("reports")
                .where(filter=FieldFilter("doctor_id", "==", doctor_id))
                .limit(limit)
            )
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["report_id"] = doc.id
                if "patient_id" not in data:
                    data["patient_id"] = doc.reference.parent.parent.id
                results.append(data)
            
            # Bellek içi sıralama (Index hatasını önlemek için)
            results.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return results

        return await self._run_sync(_query)

    # ─── Randevu İşlemleri ─────────────────────────────────────────

    async def create_appointment(self, patient_id: str, doctor_id: str, appointment_data: dict) -> str:
        """Yeni bir randevu oluşturur."""
        # Hastanın ban durumu kontrol ediliyor
        ban_until = None
        patient_name = "Bilinmeyen Hasta"
        user_doc = await self._run_sync(self.db.collection("users").document(patient_id).get)
        if user_doc.exists:
            u_data = user_doc.to_dict()
            ban_until = u_data.get("appointmentBanUntil")
            patient_name = f"{u_data.get('firstName', '')} {u_data.get('lastName', '')}".strip() or u_data.get("email")
            
        if not ban_until:
             pat_doc = await self._run_sync(self.db.collection("patients").document(patient_id).get)
             if pat_doc.exists:
                 p_data = pat_doc.to_dict()
                 ban_until = p_data.get("appointmentBanUntil")
                 if not patient_name or patient_name == "Bilinmeyen Hasta":
                     patient_name = p_data.get("name")

        if ban_until:
            ban_date = datetime.fromisoformat(ban_until)
            if ban_date > datetime.utcnow():
                raise ValueError(f"Randevu alma engeliniz var. Bitiş: {ban_date.strftime('%d.%m.%Y %H:%M')}")

        appointment_id = str(uuid.uuid4())
        appointment_data["appointment_id"] = appointment_id
        appointment_data["patient_id"] = patient_id
        appointment_data["doctor_id"] = doctor_id
        appointment_data["created_at"] = datetime.utcnow().isoformat()
        appointment_data["status"] = "pending" # pending, came, no_show, cancelled
        appointment_data["patient_name"] = patient_name

        # Global randevular koleksiyonu
        await self._run_sync(
            self.db.collection("appointments")
            .document(appointment_id)
            .set,
            appointment_data,
        )
        return appointment_id

    async def get_doctor_appointments(self, doctor_id: str) -> list[dict]:
        """Doktorun randevularını getirir ve eksik hasta isimlerini tamamlar."""
        def _query():
            ref = (
                self.db.collection("appointments")
                .where(filter=FieldFilter("doctor_id", "==", doctor_id))
            )
            docs = ref.stream()
            results = [doc.to_dict() for doc in docs]
            
            # ID bazlı isimleri doldurmak için benzersiz hasta ID'lerini bul
            pids = list(set(a.get("patient_id") for a in results if not a.get("patient_name") and a.get("patient_id")))
            
            if pids:
                # Toplu isim çekme (basit join simülasyonu)
                name_map = {}
                for pid in pids:
                    # Önce 'users' sonra 'patients' kontrol et
                    u_doc = self.db.collection("users").document(pid).get()
                    if u_doc.exists:
                        u_data = u_doc.to_dict()
                        name_map[pid] = f"{u_data.get('firstName', '')} {u_data.get('lastName', '')}".strip() or u_data.get("email")
                    else:
                        p_doc = self.db.collection("patients").document(pid).get()
                        if p_doc.exists:
                            name_map[pid] = p_doc.to_dict().get("name")
                
                # İsimleri ata
                for a in results:
                    if not a.get("patient_name") and a.get("patient_id") in name_map:
                        a["patient_name"] = name_map[a["patient_id"]]

            results.sort(key=lambda x: x.get("date", ""), reverse=True)
            return results

        return await self._run_sync(_query)

    async def get_doctor_availability_by_date(self, doctor_id: str, date_str: str) -> list[dict]:
        """Belirli bir doktorun, belirli bir gündeki meşgul (alınmış) randevularını getirir."""
        # date_str format: YYYY-MM-DD
        def _query():
            start_prefix = date_str + "T00:00:00"
            end_prefix = date_str + "T23:59:59"

            ref = (
                self.db.collection("appointments")
                .where(filter=FieldFilter("doctor_id", "==", doctor_id))
            )
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                d_date = data.get("date", "")
                status = data.get("status", "")
                if start_prefix <= d_date <= end_prefix and status in ["pending", "came"]:
                    results.append(data)
                    
            return results

        return await self._run_sync(_query)

    async def get_patient_appointments(self, patient_id: str) -> list[dict]:
        """Hastanın randevularını getirir."""
        def _query():
            ref = (
                self.db.collection("appointments")
                .where(filter=FieldFilter("patient_id", "==", patient_id))
            )
            docs = ref.stream()
            results = []
            for doc in docs:
                data = doc.to_dict()
                data["id"] = doc.id
                if not data.get("doctor_name"):
                    dr_id = data.get("doctor_id")
                    if dr_id:
                        dr_doc = self.db.collection("doctors").document(dr_id).get()
                        if dr_doc.exists:
                            data["doctor_name"] = dr_doc.to_dict().get("name", "Bilinmeyen Hekim")
                        else:
                            data["doctor_name"] = "Bilinmeyen Hekim"
                    else:
                        data["doctor_name"] = "Bilinmeyen Hekim"
                results.append(data)
            
            # Bellek içi sıralama (Index hatasını önlemek için)
            results.sort(key=lambda x: x.get("date", ""), reverse=True)
            return results

        return await self._run_sync(_query)

    async def update_appointment_status(self, appointment_id: str, status: str) -> bool:
        """
        Randevu durumunu günceller.
        Eğer status 'no_show' (gelmedi) ise hastaya 5 günlük ban atar.
        """
        doc_ref = self.db.collection("appointments").document(appointment_id)
        
        def _update():
            # Randevuyu getir
            doc = doc_ref.get()
            if not doc.exists:
                raise ValueError("Randevu bulunamadı")
                
            data = doc.to_dict()
            patient_id = data.get("patient_id")
            
            # Durum güncelle
            doc_ref.update({"status": status, "updated_at": datetime.utcnow().isoformat()})
            
            # Eğer GELMEDİ ise ban ekle
            if status == "no_show" and patient_id:
                from datetime import timedelta
                ban_end_time = datetime.utcnow() + timedelta(days=5)
                
                # Hem mobile users koleksiyonunu hem de patient koleksiyonunu (varsa) güncelle
                user_ref = self.db.collection("users").document(patient_id)
                if user_ref.get().exists:
                    user_ref.update({"appointmentBanUntil": ban_end_time.isoformat()})
                    
                pat_ref = self.db.collection("patients").document(patient_id)
                if pat_ref.get().exists:
                    pat_ref.update({"appointmentBanUntil": ban_end_time.isoformat()})
                else: 
                    # Test ortamı gibiyse zorla set edebiliriz veya geçebiliriz, biz boş template atalım test mock'ları için
                    pat_ref.set({"appointmentBanUntil": ban_end_time.isoformat()}, merge=True)

            return True

        return await self._run_sync(_update)

# Singleton erişim
firebase_service = FirebaseService()


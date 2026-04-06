# NİZAM-I ŞİFA — TAM PROJE ŞEMATİĞİ (BLUEPRINT)

> Bu doküman, Nizam-ı Şifa projesinin **her bileşenini, her dosyasını, her fonksiyonunu ve her akışını** detaylı olarak anlatır. Başka bir AI modeline girdi olarak verilebilecek şekilde hazırlanmıştır.

---

## GENEL BAKIŞ

**Proje Adı:** Nizam-ı Şifa — Klinik Karar Destek Sistemi (CDSS)
**Metodoloji:** Agile (Scrum), 3 kişilik ekip
**Temel Amaç:** Hastaların kullandıkları ilaçların yan etkilerini sistematik olarak takip eden, SIDER veri tabanı ile çapraz karşılaştırma yapan ve Google Gemini 2.0 Flash LLM modeli ile hekimlere klinik analiz sunan yapay zeka destekli sağlık bilişim sistemi.

**4 Ana Komponent:**
1. **Gemini LLM Modeli** — Vertex AI üzerinden Gemini 2.0 Flash ile klinik çıkarım, tedavi analizi, ilaç önerisi
2. **Backend API** — Python FastAPI, Firebase Admin SDK, Vertex AI SDK
3. **Mobil Uygulama** — React Native + Expo + Firebase Auth
4. **Web Arayüzü** — Hekim paneli (saf HTML/CSS/JS), doktor login/register/hasta yönetimi

**Motivasyon:** MHRS (Merkezi Hekim Randevu Sistemi) gibi uygulamalarda ilaç yan etkisi takibi yapılmamaktadır. Bu açık boşluk, gecikmiş müdahaleye ve veri kaybına yol açar. Nizam-ı Şifa, hastanın mobil uygulamadan yan etkilerini anlık raporlamasını, sistemin SIDER veri tabanıyla otomatik karşılaştırma yapmasını ve Gemini LLM ile risk analizi üretmesini sağlar. Bu, reaktif tıptan proaktif tıbba geçişi destekler.

**Neden LLM (Gemini)? Neden kendi modelimizi eğitmedik?**
1. **Donanım maliyeti:** Tıbbi LLM eğitmek birden fazla NVIDIA A100/H100 GPU gerektirir (onbinlerce dolar). Üniversite projesi için erişilemez.
2. **Bulut API ekonomisi:** Vertex AI'da Gemini 2.0 Flash, istek başına (per-token) fiyatlandırma ile aylık birkaç dolara güçlü AI sağlar. Kendi model eğitiminden katbekat ucuz.
3. **Tıbbi bilgi genişliği:** Gemini, milyarlarca parametre ile eğitilmiş, geniş tıbbi literatür bilgisine sahip. Kendi eğiteceğimiz model bu genişliğe ulaşamaz. Bunun yerine SIDER verisini bağlamsal olarak prompt'a ekleyerek, LLM'in genel bilgisini spesifik ilaç verileriyle zenginleştiriyoruz (RAG benzeri yaklaşım).

---

## KOMPONENT 1: GEMİNİ LLM MODELİ (YAPAY ZEKA)

### Dosya: `backend/services/vertex_ai_service.py` (428 satır)

**Sınıf:** `VertexAIService` (Singleton pattern)
**Model:** `gemini-2.0-flash` (Google Vertex AI üzerinde)
**GCP Projesi:** `nizam-i-sifa`
**Konum:** `us-central1`

#### Başlatma
- `initialize()` metodu GCP kimlik dosyasını (`nizam-i-sifa-key.json`) ayarlar
- `vertexai.init()` ile proje ve konum yapılandırılır
- `GenerativeModel("gemini-2.0-flash")` ile model yüklenir
- Senkron `generate_content()` çağrıları `asyncio.run_in_executor()` ile asenkron hale getirilir

#### FONKSİYON 1: `generate_clinical_insight()` — Klinik Çıkarım Üretimi
**Tetiklenme:** Hasta mobil uygulamadan semptom raporu gönderdiğinde
**Girdiler:**
- `patient_id`: Hasta ID
- `report_data`: Yeni semptom raporu (ağrı seviyesi, semptomlar, yan etkiler, notlar)
- `patient_history`: Son 10 rapor geçmişi (Firestore'dan)
- `sider_data`: İlacın SIDER yan etki verisi (Firestore'dan)

**Prompt İçeriği:**
```
Sen bir Klinik Karar Destek Sistemi (CDSS) yapay zeka asistanısın.
Aşağıdaki hasta verilerini ve SIDER ilaç yan etki veri tabanını birlikte analiz et.

## HASTA VERİLERİ
- Hasta ID, Ağrı Seviyesi (/10), Bildirilen Semptomlar (isim + şiddet), Yan Etkiler, Notlar
- Hasta Geçmişi (Son 10 rapor: tarih, ağrı, semptomlar, yan etkiler)

## SIDER İLAÇ YAN ETKİ VERİ TABANI
- İlaç adı, ATC kodu, kategori, bilinen yan etkiler listesi
- Eşleşen semptomlar "🔴 EŞLEŞME" etiketi ile işaretlenmiş

## ANALİZ TALİMATLARI (4 başlık):
1. 📊 Genel Durum Değerlendirmesi
2. 💊 SIDER Yan Etki Karşılaştırması (risk yüzdesi: %0-15 Düşük, %16-35 Orta, %36-60 Yüksek, %61+ Kritik)
3. 🚨 Risk Değerlendirmesi (acil müdahale gerekiyor mu?)
4. 💡 Hekime Öneri (somut 2-3 öneri)
```

**SIDER Eşleştirme Algoritması** (`_format_sider_context()`):
- Hasta semptomları normalize edilir (küçük harf, strip)
- Her SIDER yan etkisi ile karşılaştırılır
- Eşleşme türleri: tam eşleşme, ters içerme, 3+ harfli kelime parçası eşleşmesi
- Eşleşen yan etkiler: frekans (çok yaygın ≥10%, yaygın 1-10%, nadir 0.01-0.1% vb.), şiddet, yüzde ile prompt'a eklenir
- Eşleşme sayısı raporlanır

#### FONKSİYON 2: `analyze_treatment_success()` — Tedavi Başarı Analizi
**Tetiklenme:** Doktor web panelinde "Tedavi Analizi" butonuna tıkladığında
**Girdiler:** patient_id, son 15 günlük hasta bildirimleri (trend_data), aktif reçeteler (prescriptions)
**Prompt:** Gemini'ye "Nizam-i Sifa projesinin yapay zeka tabanlı Klinik Karar Destek Asistanı" rolü verilir.
**Çıktı 4 başlık:**
1. 💊 TEDAVİ ETKİNLİĞİ (ilaçlar semptomları ne derece dindiriyor?)
2. 📈 İYİLEŞME SKORU TAHMİNİ (%)
3. ⚠️ RİSK VE YAN ETKİ ANALİZİ (çakışma analizi)
4. 👨‍⚕️ ÖZEL HEKİM YÖNLENDİRMESİ (doz artırımı, ilaç değişimi, ek test veya stabil devam)

#### FONKSİYON 3: `generate_detailed_medical_report()` — Derin Tıbbi Rapor
**Tetiklenme:** Doktor panelinde "Derin Rapor" butonuna tıkladığında
**Girdiler:** patient_id, son 10 rapor
**Çıktı:** Şikayet-Çözüm Raporu (kök neden analizi, geçici/kalıcı çözüm önerileri, hekimin sorması gereken kritik sorular)

#### FONKSİYON 4: `suggest_medications()` — İlaç Öneri Sistemi
**Tetiklenme:** Doktor panelinde "AI İlaç Önerisi" butonuna tıkladığında
**Girdiler:** patient_id, son 5 rapor, aktif reçeteler
**Çıktı:** 2 adet ilaç önerisi. Her biri:
- İlaç adı / etken madde
- Gerekçe (hangi semptoma/bulguya yönelik?)
- Olası etkileşim/risk (mevcut ilaçlarla çakışma)
**Not:** "Hekim son kararı kendi verecektir" uyarısı prompt'a dahildir.

### Yerel Kritik Kural Motoru: `backend/utils/local_rules.py` (127 satır)

**Amaç:** İnternet gerektirmeden, kural tabanlı acil durum algılama. Vertex AI çıkarımından ÖNCE çalışır.

**4 Kural:**
1. **Kritik Semptom Tespiti:** `CRITICAL_SYMPTOMS` setindeki 10 semptom: nefes darlığı, göğüs ağrısı, bilinç kaybı, şiddetli kanama, anafilaksi, felç belirtisi, ciddi alerjik reaksiyon, yüksek ateş, konvülsiyon, intihar düşüncesi → severity="critical"
2. **Yüksek Ağrı Seviyesi:** pain_level ≥ 8 → warning; pain_level ≥ 9 → critical
3. **Ciddi Yan Etki Tespiti:** `SEVERE_SIDE_EFFECTS` setindeki 7 yan etki: şiddetli döküntü, yüz şişmesi, nefes güçlüğü, kalp çarpıntısı, ciddi bulantı ve kusma, görme kaybı, bilinç bulanıklığı
4. **Alerji Uyarısı:** Hastanın bilinen alerjileri ile kullandığı ilaçlar basit string eşleşmesiyle karşılaştırılır

---

## KOMPONENT 2: BACKEND API

### Teknoloji Yığını
- **Python 3.11+** + **FastAPI** (ASGI web framework)
- **Uvicorn** (ASGI sunucu): `uvicorn main:app --host 0.0.0.0 --port 8000 --reload`
- **Pydantic v2** (veri doğrulama ve şema tanımlama)
- **pydantic-settings** (ortam değişkeni yönetimi, `.env` dosyası)
- **firebase-admin** (Firestore + Auth)
- **google-cloud-aiplatform** (Vertex AI SDK)
- **Docker** desteği mevcut (`Dockerfile` + `.dockerignore`)

### Dosya: `backend/main.py` (126 satır)
- FastAPI app oluşturma, lifespan (başlatma/kapatma) yönetimi
- Firebase ve Vertex AI servislerini başlatma
- CORS middleware (tüm origin'lere izin: `["*"]`)
- Statik dosya sunumu: `/static` → `backend/static/` (web paneli burada)
- 5 router kaydı: health, reports, patients, alerts, doctor
- Tüm endpoint'ler `/api/v1` prefix'i altında

### Dosya: `backend/config.py` (57 satır)
```
app_name = "Nizam-i Sifa API"
app_version = "0.1.0"
gcp_project_id = "nizam-i-sifa"
vertex_ai_location = "us-central1"
firebase_credentials_path = "../nizam-i-sifa-firebase-key.json"
gcp_credentials_path = "../nizam-i-sifa-key.json"
api_v1_prefix = "/api/v1"
cors_origins = ["*"]
```

### Dosya: `backend/services/firebase_service.py` (653+ satır)
**Sınıf:** `FirebaseService` (Singleton)
**Firestore koleksiyonları:** users, patients, doctors, appointments, side_effect_reports, medication_side_effects

**Ana fonksiyonlar:**
- `save_report()` — Semptom raporunu side_effect_reports koleksiyonuna kaydeder
- `get_patient_reports()` — Hasta raporlarını çeker (created_at'e göre sıralı)
- `get_patient()` — Hasta profilini patients koleksiyonundan çeker
- `save_alert()` — Alarm kaydı oluşturur (patients/{id}/alerts alt koleksiyonu)
- `get_active_alerts()` — Aktif alarmları çeker
- `get_medication_side_effects()` — SIDER yan etki verisini medication_side_effects koleksiyonundan çeker
- `update_medication_knowledge()` — Hasta raporlarından öğrenerek ilaç yan etki sayaçlarını günceller
- `get_all_doctors()` — Tüm doktor listesi
- `register_doctor()` — Yeni doktor kaydı (UUID ile), e-posta tekrarı kontrolü
- `verify_doctor()` — Doktor giriş doğrulama (e-posta + şifre)
- `get_doctor_patients()` — Doktora atanmış hastalar (doctor_id filtresi)
- `create_patient()` — Yeni hasta kaydı + users koleksiyonuna da senkronizasyon
- `search_all_patients()` — Hem patients hem users koleksiyonlarında arama (ad veya e-posta)
- `create_prescription()` — Reçete oluşturma (patients/{id}/prescriptions alt koleksiyonu + users koleksiyonundaki medications array'ine ekleme via ArrayUnion)
- `get_patient_prescriptions()` — Hasta reçeteleri
- `create_appointment()` — Randevu oluşturma (ban kontrolü dahil: appointmentBanUntil)
- `get_patient_appointments()` — Hasta randevuları
- `get_doctor_appointments()` — Doktor randevuları
- `update_appointment_status()` — Randevu durumu güncelleme (came/no_show/cancelled). "no_show" durumunda hastaya 5 günlük ban yazılır
- `get_doctor_availability_by_date()` — Belirli tarihteki randevuları çeker (müsaitlik kontrolü için)
- `get_all_medications()` — SIDER koleksiyonundaki tüm ilaçlar
- `get_doctor_reports()` — Doktora ait hastaların raporları

### Router: `backend/routers/reports.py` (136 satır)
**Endpoint:** `POST /api/v1/reports/process`
**İşlem Akışı (5 adım):**
1. Pydantic doğrulama (SymptomReportCreate şeması)
2. Yerel kritik kural kontrolü (`evaluate_critical_symptoms()`)
3. Firestore'a rapor kaydetme
4. SIDER veri tabanından ilacın yan etkilerini çekme + `update_medication_knowledge()` ile öğrenme
5. Vertex AI'dan SIDER destekli klinik çıkarım üretme (`generate_clinical_insight()`)

**İlaç adı çıkarma:** Mobil uygulamadan gelen side_effects listesindeki "İlaç: {ad}" formatından ilaç adı ayrıştırılır

### Router: `backend/routers/patients.py` (255 satır)
**Endpoint'ler:**
- `GET /patients/{id}/summary` — Hasta özeti (profil, son 5 rapor, alarm sayısı, overall_status: stable/warning/critical)
- `GET /patients/{id}/trends` — Trend analizi (7-90 gün arası, ağrı/semptom/yan etki trendleri, trend_direction: improving/stable/worsening, Vertex AI trend özeti)
- `POST /patients/{id}/prescriptions` — Reçete oluşturma
- `GET /patients/{id}/prescriptions` — Reçete listesi
- `GET /patients/{id}/appointments` — Randevu listesi
- `POST /patients/{id}/appointments` — Randevu oluşturma (ban kontrolü, 403 Forbidden)
- `DELETE /patients/{id}/appointments/{apt_id}` — Randevu iptal (yetki kontrolü)

### Router: `backend/routers/doctor.py` (387 satır)
**Endpoint'ler:**
- `GET /doctors` — Tüm doktor listesi (mobil app hekim arama)
- `POST /doctor/login` — Doktor giriş (e-posta + şifre → Firestore doğrulama)
- `POST /doctor/register` — Doktor kayıt (ad, e-posta, şifre, uzmanlık alanı)
- `GET /doctor/{id}/patients` — Doktora atanmış hastalar
- `POST /doctor/{id}/patients` — Doktor tarafından yeni hasta oluşturma
- `GET /doctor/patient/{id}/summary` — Gemini destekli hasta trend özeti
- `GET /doctor/patient/{id}/reports` — Hasta raporları listesi
- `GET /doctor/patient/{id}/treatment-analysis` — **AI: Tedavi başarı analizi** (Gemini)
- `GET /doctor/patient/{id}/suggest-medications` — **AI: İlaç öneri sistemi** (Gemini)
- `GET /doctor/medication-stats` — SIDER ilaç istatistikleri
- `GET /doctor/search-patients` — Global hasta arama (q parametresi, min 2 karakter)
- `POST /doctor/{id}/link-patient/{patient_id}` — Mevcut hastayı doktora bağlama (users→patients senkronizasyonu)
- `POST /doctor/patient/{id}/reset-password` — Hasta şifre sıfırlama
- `GET /doctor/{id}/appointments` — Doktor randevuları
- `PUT /doctor/appointment/{id}/status` — Randevu durumu güncelleme (came/no_show/cancelled)
- `GET /doctor/{id}/availability?date=YYYY-MM-DD` — Müsaitlik sorgusu (08:00-18:00, 20 dakikalık slotlar, dolu/boş bilgisi)

### Router: `backend/routers/alerts.py` (103 satır)
**Endpoint:** `POST /api/v1/alerts/evaluate`
- Semptom verilerini değerlendirir, alarm üretir
- Alert türleri: SYMPTOM_ESCALATION, SEVERE_PAIN, SIDE_EFFECT, ALLERGIC_REACTION
- Severity seviyeleri: CRITICAL, WARNING, INFO
- Alarmlar Firebase'e kaydedilir
- `requires_immediate_action` flag'i döner

### Router: `backend/routers/health.py` (30 satır)
**Endpoint:** `GET /api/v1/health`
- Sistem durumu, uptime, Firebase + Vertex AI bağlantı durumu

### Pydantic Şemaları (`backend/schemas/`)
- `report.py`: SymptomReportCreate (patient_id, symptoms[], pain_level, side_effects[], medication_name, notes), SymptomReportResponse
- `patient.py`: PatientProfile, PatientSummaryResponse, TrendDataPoint, TrendAnalysisResponse
- `alert.py`: Alert, AlertEvaluationRequest, AlertEvaluationResponse, AlertType (enum), AlertSeverity (enum)
- `prescription.py`: Reçete şeması

---

## KOMPONENT 3: MOBİL UYGULAMA

### Teknoloji Yığını
- **React Native 0.76+** (çapraz platform mobil framework)
- **Expo ~52.0** (geliştirme araç zinciri, buildsız test)
- **@react-navigation** (Stack Navigator + Bottom Tab Navigator)
- **Firebase Compat v8** (Authentication — compat kullanılmasının sebebi: v9 modüler Auth Expo'da 'auth has not been registered' hatası verir)
- **Firebase Modüler v9** (Firestore gerçek zamanlı dinleme - onSnapshot)
- **axios** (Backend API iletişimi, interceptor ile auth token ekleme)
- **react-native-safe-area-context** (cihaz güvenli alan yönetimi)

### Dosya: `mobile/src/config/firebase.js`
- Firebase uygulaması `initializeApp()` ile başlatılır
- Auth: `firebase.auth()` (compat)
- Firestore: `getFirestore()` (modüler v9)
- Yapılandırma: apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId

### Dosya: `mobile/src/config/api.js` (53 satır)
- axios instance: baseURL Ngrok tüneli veya LAN IP
- Request interceptor: Firebase ID Token otomatik ekleme (`Authorization: Bearer {token}`)
- Timeout: 30 saniye

### Dosya: `mobile/src/services/api.js`
- Tüm API çağrıları burada tanımlı: processReport, getPatientSummary, getAlerts, vb.
- Ngrok URL kullanılır (geliştirme ortamında)

### Dosya: `mobile/src/context/AuthContext.js` (113 satır)
- React Context ile global auth state yönetimi
- `onAuthStateChanged()` dinleyicisi ile oturum durumu takibi
- Firestore'dan kullanıcı profili çekme (`getDoc()`)
- `login()`, `register()`, `logout()` fonksiyonları

### Navigasyon: `mobile/src/navigation/AppNavigator.js` (216 satır)
**Auth durumuna göre yönlendirme:**
- `user === null` → AuthNavigator (Login, Register, ForgotPassword)
- `user !== null` → MainTabNavigator + Stack ekranları

**Bottom Tab Navigator (4 tab):**
1. 🏠 Ev (HomeScreen)
2. 💊 Rapor (ReportScreen)
3. 🧍‍♂️ 3D Vücut (DoctorSearchScreen)
4. 👤 Profil (ProfileScreen)

**Stack Navigator (modal ekranlar):**
- AppointmentBooking, MedicationDetails, MedicationList, ReportHistory, AppointmentDetails, AppointmentHistory

### EKRANLAR (13 ekran):

#### 1. LoginScreen.js (9395 byte)
- E-posta + şifre ile Firebase Auth girişi
- Animasyonlu gradient arka plan
- "Şifremi Unuttum" ve "Kayıt Ol" yönlendirmeleri
- Hata mesajları (Türkçe)

#### 2. RegisterScreen.js (10471 byte)
- Ad, soyad, e-posta, şifre, şifre tekrar alanları
- Firebase Auth `createUserWithEmailAndPassword()`
- Firestore'a kullanıcı profili kaydetme (firstName, lastName, email, role:"patient", createdAt)

#### 3. ForgotPasswordScreen.js (6495 byte)
- E-posta ile Firebase `sendPasswordResetEmail()`
- Başarı/hata bildirimi

#### 4. HomeScreen.js (24571 byte) — ANA DASHBOARD
- Firebase Firestore'dan **gerçek zamanlı veri dinleme** (`onSnapshot`):
  - Kullanıcı profili (users koleksiyonu)
  - Aktif ilaçlar (medications array)
  - Yaklaşan randevular (appointments koleksiyonu, status="pending")
  - Son raporlar (side_effect_reports koleksiyonu)
- Karşılama mesajı (kullanıcı adıyla)
- İlaç kartları (ilaç adı + dozaj)
- Randevu kartları (doktor adı, tarih, durum)
- Rapor kartları (tarih, ağrı seviyesi)
- İyileşme skoru göstergesi (healingScore)

#### 5. ReportScreen.js (21770 byte) — YAN ETKİ RAPORLAMA
- Ağrı seviyesi slider'ı (0-10)
- Semptom seçici (çoklu seçim + şiddet belirleme: mild/moderate/severe/critical)
- Yan etki seçici
- İlaç adı girişi
- Serbest metin not alanı
- "Gönder" → Backend API `POST /reports/process` → AnalysisScreen'e yönlendirir

#### 6. AnalysisScreen.js (20630 byte) — AI ANALİZ SONUCU
- Backend'den dönen Gemini AI klinik değerlendirmesini gösterir
- Kritik alarmlar varsa kırmızı banner
- AI insight metni (Markdown benzeri formatta)
- Ağrı seviyesi, semptom sayısı özeti

#### 7. SymptomFormScreen.js (25696 byte) — 3D/2D İNTERAKTİF SEMPTOM SEÇİMİ
- İnsan vücut modeli üzerinde dokunarak semptom bölgesi seçimi
- Seçilen bölgeye göre semptom listesi filtreleme
- Şiddet seviyesi belirleme

#### 8. DoctorSearchScreen.js (31486 byte) — DOKTOR ARAMA VE RANDEVU
- Backend'den tüm doktor listesi (`GET /doctors`)
- Uzmanlık alanına göre filtreleme
- Doktor kartları (ad, uzmanlık, e-posta)
- "MHRS'ye Git" butonu (dış link)
- "Randevu Al" butonu → AppointmentBookingScreen'e yönlendirir

#### 9. AppointmentBookingScreen.js (14904 byte) — RANDEVU ALMA
- Tarih seçici (takvim)
- Saat seçici (doktorun müsait saatleri: `GET /doctor/{id}/availability?date=...`)
- 20 dakikalık slotlar (08:00-18:00)
- Dolu slotlar gri/deaktif
- Not alanı
- "Randevu Oluştur" → `POST /patients/{id}/appointments`
- Ban kontrolü: Hastanın appointmentBanUntil tarihi varsa 403 hatası ve uyarı

#### 10. AppointmentHistoryScreen.js (6247 byte) — RANDEVU GEÇMİŞİ
- Tüm randevuların listesi (bekleyen, tamamlanan, iptal edilen)
- Durum renk kodlaması

#### 11. AppointmentDetailsScreen.js (9088 byte) — RANDEVU DETAY
- Tekil randevu detayları (doktor, tarih, saat, durum, notlar)
- İptal butonu (yetki kontrolü)

#### 12. MedicationListScreen.js (4873 byte) — İLAÇ LİSTESİ
- Aktif ilaçlar ve dozaj bilgileri
- Firestore users koleksiyonundaki medications array'inden

#### 13. MedicationDetailsScreen.js (6472 byte) — İLAÇ DETAY
- Tekil ilaç detayları (ad, dozaj, başlangıç tarihi vb.)

#### 14. ReportHistoryScreen.js (11284 byte) — RAPOR GEÇMİŞİ
- Geçmiş semptom raporları listesi
- Tarih, ağrı seviyesi, semptom sayısı

#### 15. ProfileScreen.js (14475 byte) — PROFİL
- Kullanıcı bilgileri (ad, soyad, e-posta)
- Düzenleme imkanı
- Çıkış yap butonu (`firebase.auth().signOut()`)

---

## KOMPONENT 4: WEB ARAYÜZÜ (HEKİM PANELİ)

### Dosyalar: `backend/static/` dizininde
- `login.html` (5909 byte) — Doktor giriş sayfası
- `register.html` (6632 byte) — Doktor kayıt sayfası
- `doctor.html` (89361 byte!) — Ana doktor paneli (SPA benzeri)
- `index.html` (4616 byte) — Ana sayfa / yönlendirme
- `404.html` (1808 byte) — Hata sayfası

### login.html — Doktor Giriş
- E-posta + şifre formu
- `POST /api/v1/doctor/login` API çağrısı
- Başarılı giriş → localStorage'a doktor verisi kaydetme → doctor.html'e yönlendirme
- Kayıt ol linki → register.html

### register.html — Doktor Kayıt
- Ad-soyad, e-posta, şifre, uzmanlık alanı formu
- `POST /api/v1/doctor/register` API çağrısı
- Başarılı kayıt → login.html'e yönlendirme

### doctor.html — ANA HEKİM PANELİ (89KB, çok büyük SPA)
Bu dosya projenin en büyük dosyasıdır ve tam kapsamlı bir hekim yönetim paneli sunar:

**Sol Panel (Sidebar):**
- Doktor bilgileri (ad, uzmanlık)
- Menü: Dashboard, Hastalarım, Hasta Ara, Randevular, İlaç İstatistikleri
- Çıkış yap butonu

**Dashboard Sekmesi:**
- Toplam hasta sayısı, aktif rapor sayısı, bugünkü randevu sayısı
- Son aktiviteler listesi

**Hastalarım Sekmesi:**
- Doktora atanmış hastaların listesi (`GET /doctor/{id}/patients`)
- Her hasta için: Ad, e-posta, son rapor tarihi
- Hastaya tıklayınca hasta detay paneli açılır

**Hasta Detay Paneli:**
- **Kişisel Bilgiler:** Ad, e-posta, yaş, cinsiyet
- **Aktif İlaçlar:** Reçeteli ilaçlar listesi (tarih, doz, notlar)
- **Yeni Reçete Yazma:** İlaç adı, doz, talimatlar → `POST /patients/{id}/prescriptions` (Firestore'a kaydeder + users koleksiyonundaki medications array'ini günceller)
- **Semptom Raporları:** Hastanın tüm geçmiş raporları (tarih, ağrı, semptomlar, AI çıkarımı)
- **🤖 AI Tedavi Analizi Butonu:** `GET /doctor/patient/{id}/treatment-analysis` → Gemini analiz sonucu modal'da gösterilir
- **🤖 AI İlaç Önerisi Butonu:** `GET /doctor/patient/{id}/suggest-medications` → 2 ilaç önerisi
- **🤖 Derin Tıbbi Rapor Butonu:** Şikayet-çözüm raporu

**Hasta Ara Sekmesi:**
- Arama kutusu (min 2 karakter)
- `GET /doctor/search-patients?q=...`
- Hem patients hem users koleksiyonlarında arama
- Sonuçlardan hasta seçme → "Hastalarıma Ekle" butonu (`POST /doctor/{id}/link-patient/{patient_id}`)

**Randevular Sekmesi:**
- Doktorun tüm randevuları (`GET /doctor/{id}/appointments`)
- Durum güncelleme: "Geldi" (came), "Gelmedi" (no_show → hastaya 5 gün ban), "İptal" (cancelled)
- `PUT /doctor/appointment/{id}/status`

**İlaç İstatistikleri Sekmesi:**
- SIDER veri tabanındaki tüm ilaçlar (`GET /doctor/medication-stats`)
- Her ilaç için: ad, kategori, toplam yan etki sayısı, kritik yan etkiler

---

## VERİ MİMARİSİ (Firestore NoSQL)

### Koleksiyon: `users` (mobil app kullanıcıları)
```
{
  "firstName": "Ahmet",
  "lastName": "Yılmaz",
  "email": "ahmet@example.com",
  "role": "patient",
  "medications": [
    {"medication_name": "Metformin", "dosage": "500mg", "prescribed_at": "..."}
  ],
  "healingScore": 75,
  "createdAt": timestamp
}
```

### Koleksiyon: `patients` (doktor panelinden oluşturulan hastalar)
```
{
  "name": "Ahmet Yılmaz",
  "email": "ahmet@example.com",
  "age": 45,
  "gender": "Erkek",
  "doctor_id": "uuid-doctor",
  "appointmentBanUntil": null | ISO tarih,
  "created_at": ISO tarih
}
```
**Alt koleksiyonlar:** `reports`, `prescriptions`, `alerts`

### Koleksiyon: `doctors`
```
{
  "name": "Dr. Elif Kaya",
  "email": "elif@hospital.com",
  "password": "hashed",
  "specialty": "Dahiliye",
  "created_at": ISO tarih
}
```

### Koleksiyon: `appointments`
```
{
  "patient_id": "...",
  "doctor_id": "...",
  "date": "2026-04-10T14:20:00",
  "status": "pending" | "came" | "no_show" | "cancelled",
  "patient_name": "Ahmet Yılmaz",
  "notes": "Kontrol muayenesi"
}
```

### Koleksiyon: `side_effect_reports` (semptom raporları)
```
{
  "patient_id": "...",
  "symptoms": [{"name": "Baş ağrısı", "severity": "moderate"}],
  "side_effects": ["Bulantı", "İlaç: Metformin"],
  "pain_level": 6,
  "medication_name": "Metformin",
  "notes": "Sabah dozundan sonra başladı",
  "created_at": ISO tarih,
  "ai_insight": "Gemini analiz metni..."
}
```

### Koleksiyon: `medication_side_effects` (SIDER veri tabanı)
```
{
  "drug_name": "Metformin",
  "drug_name_en": "Metformin",
  "atc_code": "A10BA02",
  "category": "Antidiyabetik",
  "side_effects": [
    {"name": "Bulantı", "frequency": "very_common", "frequency_pct": 25, "severity": "mild"},
    {"name": "Diyare", "frequency": "common", "frequency_pct": 8, "severity": "mild"}
  ],
  "critical_effects": ["Laktik Asidoz"],
  "total_side_effects": 15
}
```

### Güvenlik: `firestore.rules`
- Giriş yapmış kullanıcılar kendi UID'leri ile eşleşen users dokümanlarına erişebilir
- Kendi raporlarını okuyabilir/yazabilir
- Kendi randevularını yönetebilir

---

## PROJE DOSYA YAPISI

```
c:\nizam-i-sifa\
├── backend/
│   ├── main.py                     # FastAPI giriş noktası (126 satır)
│   ├── config.py                   # Pydantic ayarlar (57 satır)
│   ├── requirements.txt            # Python bağımlılıkları
│   ├── Dockerfile                  # Docker konteyner yapılandırması
│   ├── routers/
│   │   ├── health.py               # Health check endpoint (30 satır)
│   │   ├── reports.py              # Semptom raporu işleme (136 satır)
│   │   ├── patients.py             # Hasta endpoint'leri (255 satır)
│   │   ├── alerts.py               # Alarm endpoint'leri (103 satır)
│   │   └── doctor.py               # Doktor/Admin endpoint'leri (387 satır)
│   ├── services/
│   │   ├── firebase_service.py     # Firebase Firestore CRUD (653+ satır)
│   │   └── vertex_ai_service.py    # Gemini AI çıkarım servisi (428 satır)
│   ├── schemas/
│   │   ├── report.py               # Rapor Pydantic şemaları
│   │   ├── patient.py              # Hasta Pydantic şemaları
│   │   ├── alert.py                # Alarm Pydantic şemaları
│   │   └── prescription.py         # Reçete şeması
│   ├── utils/
│   │   └── local_rules.py          # Yerel kritik semptom kuralları (127 satır)
│   └── static/
│       ├── index.html              # Ana sayfa (4616 byte)
│       ├── login.html              # Doktor giriş (5909 byte)
│       ├── register.html           # Doktor kayıt (6632 byte)
│       ├── doctor.html             # Hekim paneli (89361 byte!)
│       └── 404.html                # Hata sayfası
├── mobile/
│   ├── App.js                      # Expo giriş noktası
│   ├── package.json                # NPM bağımlılıkları
│   └── src/
│       ├── config/
│       │   ├── firebase.js         # Firebase yapılandırması
│       │   └── api.js              # axios + LAN IP yapılandırması
│       ├── context/
│       │   └── AuthContext.js       # Global auth state (113 satır)
│       ├── navigation/
│       │   └── AppNavigator.js      # Navigasyon yapısı (216 satır)
│       ├── services/
│       │   └── api.js              # API çağrıları (Ngrok URL)
│       └── screens/
│           ├── auth/
│           │   ├── LoginScreen.js
│           │   ├── RegisterScreen.js
│           │   └── ForgotPasswordScreen.js
│           ├── main/
│           │   ├── HomeScreen.js          # Dashboard (24KB)
│           │   ├── ReportScreen.js         # Yan etki raporlama (21KB)
│           │   ├── AnalysisScreen.js       # AI analiz sonucu (20KB)
│           │   ├── SymptomFormScreen.js     # 3D semptom seçimi (25KB)
│           │   ├── DoctorSearchScreen.js    # Doktor arama (31KB)
│           │   ├── AppointmentBookingScreen.js  # Randevu alma (14KB)
│           │   ├── AppointmentHistoryScreen.js
│           │   ├── AppointmentDetailsScreen.js
│           │   ├── MedicationListScreen.js
│           │   ├── MedicationDetailsScreen.js
│           │   ├── ReportHistoryScreen.js
│           │   └── ProfileScreen.js        # Profil (14KB)
│           ├── AnalysisScreen.js
│           └── SymptomFormScreen.js
├── firebase.json                   # Firebase CLI yapılandırması
├── firestore.rules                 # Firestore güvenlik kuralları
├── nizam-i-sifa-firebase-key.json  # Firebase Admin SDK key
├── nizam-i-sifa-key.json           # GCP Vertex AI key
└── .env                            # Ortam değişkenleri
```

---

## VERİ AKIŞLARI

### Akış 1: Hasta Yan Etki Raporlama (Uçtan Uca)
```
Hasta (Mobil App)
  → ReportScreen: ağrı, semptom, yan etki, ilaç bilgisi girer
  → axios POST /api/v1/reports/process
  → FastAPI Backend:
    → Adım 1: Pydantic ile veri doğrulama
    → Adım 2: local_rules.py ile kritik semptom kontrolü (10 kritik semptom + ağrı ≥8 + 7 ciddi yan etki + alerji çakışması)
    → Adım 3: Firestore'a rapor kaydetme (side_effect_reports koleksiyonu)
    → Adım 4: Kritik alarm varsa → patients/{id}/alerts alt koleksiyonuna kayıt
    → Adım 5: SIDER veri tabanından ilaç yan etkilerini çekme
    → Adım 6: update_medication_knowledge() ile yan etki öğrenimi
    → Adım 7: Vertex AI Gemini'ye prompt gönderme (hasta verileri + SIDER eşleşmeleri + geçmiş)
    → Adım 8: Gemini Türkçe klinik değerlendirme üretir
  → Response: {report_id, critical_alerts, ai_insight}
  → AnalysisScreen: AI sonucu gösterilir
```

### Akış 2: Doktor AI Analizi (Web Panel)
```
Doktor (Web Paneli)
  → Hasta detay sayfasını açar
  → "🤖 Tedavi Analizi" butonuna tıklar
  → fetch GET /api/v1/doctor/patient/{id}/treatment-analysis
  → Backend:
    → Son 20 raporu Firestore'dan çeker
    → Aktif reçeteleri çeker
    → Trend verisi hazırlar
    → Gemini'ye gönderir (reçeteler + 15 günlük trend)
    → Gemini: Tedavi etkinliği, iyileşme skoru, risk analizi, hekim yönlendirmesi
  → Response: {analysis: "...", trends: [...], reports_analyzed: N}
  → Modal'da gösterilir
```

### Akış 3: Randevu Alma ve Ban Sistemi
```
Hasta (Mobil App)
  → DoctorSearchScreen: Doktor seçer
  → AppointmentBookingScreen: Tarih + saat seçer
  → Backend:
    → appointmentBanUntil kontrolü (ban varsa 403 Forbidden)
    → Doktor müsaitlik kontrolü (20 dakikalık slot)
    → appointments koleksiyonuna kayıt (status: "pending")
  → Doktor (Web Paneli):
    → Randevular sekmesi → "Gelmedi" butonu
    → Backend: update_appointment_status("no_show")
      → Hastaya 5 günlük appointmentBanUntil yazılır
    → Hasta bir sonraki randevu almaya çalıştığında ban mesajı görür
```

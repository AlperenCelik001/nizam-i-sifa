# Nizam-ı Şifa - Sistem Başlatma Rehberi (Runbook)

Nizam-ı Şifa projesini "Büyük Final" veya jüri sunumu için eksiksiz bir şekilde ayağa kaldırmak istiyorsanız, aşağıdaki adımları sırasıyla, ayrı terminaller (CMD, PowerShell veya VS Code Terminal) kullanarak çalıştırmanız gerekmektedir.

| Adım | Bileşen | Çalışma Dizini | Komut | Port / Erişim |
|---|---|---|---|---|
| 1 | Backend (FastAPI) | `c:\nizam-i-sifa\backend` | `uvicorn main:app --host 0.0.0.0 --port 8000 --reload` | `localhost:8000` |
| 2 | Köprü (Ngrok) | `c:\nizam-i-sifa` | `ngrok http 8000` | `https://*.ngrok-free.app` |
| 3 | Hekim Web Paneli | `c:\nizam-i-sifa\web` | `python -m http.server 5500` | `localhost:5500/doctor.html` |
| 4 | Mobil Uygulama (Expo) | `c:\nizam-i-sifa\mobile` | `npx expo start --clear --port 8081` | `localhost:8081` |
| 5 | Canlı Simülasyon | `c:\nizam-i-sifa\backend\tests` | `python api_test.py` | Terminal Çıktısı |

---

## 🚀 Adım Adım Başlatma Talimatları

### Adım 1: FastAPI Backend Sunucusunu Başlatma
Yapay zeka (Gemini), veri işleme ve ana API mantığını yürüten sunucuyu başlatın.
```bash
cd c:\nizam-i-sifa\backend
# Sanal ortam aktif değilse önce aktif edin: ..\.venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*Başarılı Çıktı:* `Application startup complete.`

### Adım 2: Ngrok ile Dünyaya Açılma
Mobil uygulamanın (telefonunuzun) veya bağımsız internet bağlantılarının Localhost'taki backend'e ulaşabilmesi için Ngrok tünelini açın.
```bash
# Yeni bir terminal açın
ngrok http 8000
```
> **⚠️ ÇOK ÖNEMLİ HATIRLATMA:** Ngrok çalıştıktan sonra ekranda beliren `Forwarding https://[RASSAL-KARAKTERLER].ngrok-free.app` adresini kopyalayın.
> Ardından `c:\nizam-i-sifa\mobile\src\services\api.js` dosyasını açıp `baseURL` (veya ilgili API URL değişkeni) değerini bu yeni link ile güncelleyin. Eski Ngrok adresi geçersizdir!

### Adım 3: Hekim Web Paneli (Dashboard)
Doktorların hastaları inceleyebileceği web arayüzünü ayağa kaldırın.
```bash
# Yeni bir terminal açın
cd c:\nizam-i-sifa\web
python -m http.server 5500
```
*Tarayıcıda açın:* `http://localhost:5500/doctor.html`

### Adım 4: Mobil Uygulama (Expo)
Nizam-ı Şifa mobil uygulamasını geliştirici modunda, port çakışmalarını önleyip önbelleği temizleyerek başlatın.
```bash
# Yeni bir terminal açın
cd c:\nizam-i-sifa\mobile
npx expo start --clear --port 8081
```
*Test Etmek İçin:* Terminalde çıkan QR kodu telefonunuzdaki **Expo Go** uygulaması ile okutun.

### Adım 5: Jüri Simülasyonu (Canlı Test)
Jüri sunumu sırasında, backend'in ne kadar hızlı ve doğru tepki verdiğini canlı olarak kanıtlamak için test scriptini kullanın.
```bash
# Yeni bir terminal açın
cd c:\nizam-i-sifa\backend\tests
# Sanal ortamın aktif olduğundan emin olun
python api_test.py
```
Bu script, sanal bir hasta veya semptom verisini API'ye gönderecek ve backend'den (Gemini dahil) gelen yanıtı konsolda gösterecektir.

---

### 🔥 Arka Plan Bilgisi: Firebase / Firestore
- **Veritabanı Tetikleyicileri:** Sunum sırasında ayrı bir veritabanı sunucusu başlatmanıza gerek **yoktur**. Firebase bulutta barındırılır (Serverless).
- Backend (FastAPI) işlemlerini tamamladığında veya mobil uygulama üzerinden bir hasta raporu yollandığında, Firestore'a veri yazılır. 
- Eğer `doctor.html` paneliniz veya mobil uygulamanız Firebase'i dinliyorsa (`onSnapshot`), bu veriler hiçbir yenileme yapmadan **eşzamanlı (real-time)** olarak arayüze düşecektir. Jürinin dikkatini çekecek en önemli "canlı soket" yeteneği budur.

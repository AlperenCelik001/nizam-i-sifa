# Nizam-ı Şifa - Sistem Başlatma Rehberi (Runbook)

Nizam-ı Şifa projesini "Büyük Final" veya jüri sunumu için eksiksiz bir şekilde ayağa kaldırmak istiyorsanız, aşağıdaki adımları sırasıyla, ayrı terminaller (CMD, PowerShell veya VS Code Terminal) kullanarak çalıştırmanız gerekmektedir.

| Adım | Bileşen | Çalışma Dizini | Komut | Port / Erişim |
|---|---|---|---|---|
| 1 | Backend (FastAPI) | `c:\nizam-i-sifa\backend` | `uvicorn main:app --host 0.0.0.0 --port 8000 --reload` | `localhost:8000` |
| 2 | Köprü (Ngrok) | `c:\nizam-i-sifa` | `ngrok http 8000` | `https://*.ngrok-free.app` |
| 3 | Hekim Web Paneli | `c:\nizam-i-sifa\backend\static` | `python -m http.server 5500` | `localhost:5500/doctor.html` |
| 4 | Mobil Uygulama (Expo) | `c:\nizam-i-sifa\mobile` | `npx expo start --clear --port 8081` | `localhost:8081` |
| 5 | Canlı Simülasyon | `c:\nizam-i-sifa\backend\tests` | `python api_test.py` | Terminal Çıktısı |

---

## 🚀 Adım Adım Başlatma Talimatları

### Adım 1: FastAPI Backend Sunucusunu Başlatma
```bash
cd c:\nizam-i-sifa\backend
# Sanal ortamı aktif et
..\.venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Adım 2: Ngrok ile Dış Bağlantı
```bash
# Yeni bir terminalde
ngrok http 8000
```
> **⚠️ KRİTİK:** Ekranda çıkan `Forwarding https://xxxx.ngrok-free.app` adresini kopyalayın.

### Adım 3: Dosyaları Güncelleme
Ngrok'tan aldığınız adresi şu iki yere yapıştırın:
1. `c:\nizam-i-sifa\mobile\src\services\api.js` -> `const EXPO_PUBLIC_API_URL = 'https://xxxx.ngrok-free.app';`
2. `c:\nizam-i-sifa\mobile\.env` -> `EXPO_PUBLIC_API_URL=https://xxxx.ngrok-free.app`

### Adım 4: Mobil Uygulama (Expo) - IP Sabitleme
Expo'nun yanlış ağ kartını seçmemesi için şu komutla başlatın:
```bash
cd c:\nizam-i-sifa\mobile
$env:REACT_NATIVE_PACKAGER_HOSTNAME='172.21.133.247'; npx expo start --clear --port 8081
```

### Adım 5: Hekim Paneli (Opsiyonel)
```bash
# Yeni bir terminalde
cd c:\nizam-i-sifa\backend\static
python -m http.server 5500
```
*Giriş linki:* [http://localhost:5500/doctor.html](http://localhost:5500/doctor.html) (Veya Adım 2'deki Ngrok URL'si + `/static/doctor.html`)

---

### 🔥 Arka Plan Bilgisi: Firebase / Firestore
- **Veritabanı Tetikleyicileri:** Sunum sırasında ayrı bir veritabanı sunucusu başlatmanıza gerek **yoktur**. Firebase bulutta barındırılır (Serverless).
- Backend (FastAPI) işlemlerini tamamladığında veya mobil uygulama üzerinden bir hasta raporu yollandığında, Firestore'a veri yazılır. 
- Eğer `doctor.html` paneliniz veya mobil uygulamanız Firebase'i dinliyorsa (`onSnapshot`), bu veriler hiçbir yenileme yapmadan **eşzamanlı (real-time)** olarak arayüze düşecektir. Jürinin dikkatini çekecek en önemli "canlı soket" yeteneği budur.

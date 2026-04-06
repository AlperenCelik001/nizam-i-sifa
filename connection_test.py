"""
Nizam-i Sifa — Vertex AI Data Store Bağlantı Testi
====================================================
Bu script, Google Cloud Vertex AI üzerindeki 'nizam-i-sifa-hafiza-v1'
Data Store'a erişimi doğrular.

Kullanım:
    python connection_test.py
"""

import os
import sys
import json
from datetime import datetime

# Windows konsol UTF-8 desteği
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

# ─── Yapılandırma ───────────────────────────────────────────────────
PROJECT_ID = "nizam-i-sifa"
LOCATION = "global"
DATA_STORE_ID = "nizam-i-sifa-hafiza-v1"
KEY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nizam-i-sifa-key.json")

# ─── Yardımcı Fonksiyonlar ──────────────────────────────────────────

def print_header():
    print("=" * 60)
    print("  Nizam-i Sifa — Vertex AI Bağlantı Testi")
    print("=" * 60)
    print(f"  Tarih     : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"  Proje     : {PROJECT_ID}")
    print(f"  Data Store: {DATA_STORE_ID}")
    print(f"  Konum     : {LOCATION}")
    print("-" * 60)


def check_key_file():
    """Hizmet hesabı anahtar dosyasını kontrol eder."""
    print("\n[1/4] Anahtar dosyası kontrol ediliyor...")

    if not os.path.exists(KEY_FILE):
        print(f"  ❌ HATA: '{KEY_FILE}' bulunamadı!")
        return False

    try:
        with open(KEY_FILE, "r") as f:
            key_data = json.load(f)

        required_fields = ["type", "project_id", "private_key", "client_email"]
        for field in required_fields:
            if field not in key_data:
                print(f"  ❌ HATA: Anahtar dosyasında '{field}' alanı eksik!")
                return False

        print(f"  ✅ Anahtar dosyası bulundu: {os.path.basename(KEY_FILE)}")
        print(f"     Hizmet Hesabı: {key_data['client_email']}")
        print(f"     Proje ID: {key_data['project_id']}")
        return True

    except json.JSONDecodeError:
        print(f"  ❌ HATA: Anahtar dosyası geçerli JSON değil!")
        return False


def check_credentials():
    """Google Cloud kimlik doğrulamasını test eder."""
    print("\n[2/4] Kimlik doğrulama test ediliyor...")

    try:
        from google.oauth2 import service_account

        credentials = service_account.Credentials.from_service_account_file(
            KEY_FILE,
            scopes=["https://www.googleapis.com/auth/cloud-platform"]
        )

        print(f"  ✅ Kimlik doğrulama başarılı!")
        print(f"     Hesap: {credentials.service_account_email}")
        return credentials

    except ImportError:
        print("  ❌ HATA: 'google-auth' paketi yüklü değil!")
        print("     Çözüm: pip install google-auth")
        return None
    except Exception as e:
        print(f"  ❌ HATA: Kimlik doğrulama başarısız — {e}")
        return None


def check_discoveryengine(credentials):
    """Vertex AI Discovery Engine (Data Store) erişimini test eder."""
    print("\n[3/4] Vertex AI Data Store erişimi test ediliyor...")

    try:
        from google.cloud import discoveryengine_v1 as discoveryengine

        client = discoveryengine.DataStoreServiceClient(credentials=credentials)

        # default_collection altındaki Data Store'ları listele
        parent = f"projects/{PROJECT_ID}/locations/{LOCATION}/collections/default_collection"
        print(f"     Koleksiyon: {parent}")

        found = False
        stores = client.list_data_stores(parent=parent)
        for store in stores:
            if DATA_STORE_ID in store.name or DATA_STORE_ID in store.display_name:
                print(f"  ✅ Data Store erişimi başarılı!")
                print(f"     Ad: {store.display_name}")
                print(f"     Tam Yol: {store.name}")
                print(f"     Durum: AKTİF")
                found = True
                break

        if not found:
            print(f"  ❌ HATA: Data Store bulunamadı — '{DATA_STORE_ID}' mevcut değil.")
            print(f"     Çözüm: Data Store ID'sini kontrol edin.")

        return found

    except ImportError:
        print("  ❌ HATA: 'google-cloud-discoveryengine' paketi yüklü değil!")
        print("     Çözüm: pip install google-cloud-discoveryengine")
        return False
    except Exception as e:
        error_msg = str(e)
        if "403" in error_msg or "PERMISSION_DENIED" in error_msg:
            print(f"  ❌ HATA: Yetki hatası — Hizmet hesabının Data Store erişimi yok.")
            print(f"     Çözüm: GCP Console'da IAM ayarlarını kontrol edin.")
        elif "404" in error_msg or "NOT_FOUND" in error_msg:
            print(f"  ❌ HATA: Data Store bulunamadı — '{DATA_STORE_ID}' mevcut değil.")
            print(f"     Çözüm: Data Store ID'sini kontrol edin.")
        else:
            print(f"  ❌ HATA: Data Store erişimi başarısız — {e}")
        return False


def print_summary(results):
    """Test sonuç özetini yazdırır."""
    print("\n[4/4] Test Sonuç Özeti")
    print("=" * 60)

    all_passed = all(results.values())

    for test_name, passed in results.items():
        status = "✅ BAŞARILI" if passed else "❌ BAŞARISIZ"
        print(f"  {status}  — {test_name}")

    print("-" * 60)

    if all_passed:
        print("  🎉 TÜM TESTLER BAŞARILI!")
        print("     Vertex AI Data Store bağlantısı kuruldu.")
        print("     Sistem üretime hazır.")
    else:
        print("  ⚠️  BAZI TESTLER BAŞARISIZ!")
        print("     Lütfen hata mesajlarını inceleyip düzeltin.")

    print("=" * 60)
    return all_passed


def main():
    print_header()

    results = {}

    # Test 1: Anahtar dosyası
    results["Anahtar Dosyası Kontrolü"] = check_key_file()
    if not results["Anahtar Dosyası Kontrolü"]:
        print_summary(results)
        return False

    # Test 2: Kimlik doğrulama
    credentials = check_credentials()
    results["Kimlik Doğrulama"] = credentials is not None
    if credentials is None:
        print_summary(results)
        return False

    # Test 3: Data Store erişimi
    results["Data Store Erişimi"] = check_discoveryengine(credentials)

    # Sonuçları yazdır
    return print_summary(results)


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)

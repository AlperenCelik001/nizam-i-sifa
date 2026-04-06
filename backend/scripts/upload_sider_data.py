"""
Nizam-i Sifa — SIDER Yan Etki Verisi Batch Upload Script
==========================================================
Firestore 'medication_side_effects' koleksiyonuna SIDER kaynaklı
ilaç yan etkisi verilerini toplu olarak yükler.

Kullanım:
    cd backend
    python scripts/upload_sider_data.py

Gereksinimler:
    - Firebase Admin SDK kurulu olmalı
    - nizam-i-sifa-firebase-key.json ana dizinde bulunmalı
"""

import json
import os
import sys
from datetime import datetime

# ─── Proje kök dizinini path'e ekle ─────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(SCRIPT_DIR)
PROJECT_ROOT = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)

import firebase_admin
from firebase_admin import credentials, firestore


# ─── Yapılandırma ────────────────────────────────────────────────
FIREBASE_KEY_PATH = os.path.join(PROJECT_ROOT, "nizam-i-sifa-firebase-key.json")
SIDER_DATA_PATH = os.path.join(BACKEND_DIR, "data", "sider_medication_side_effects.json")
COLLECTION_NAME = "medication_side_effects"


def initialize_firebase():
    """Firebase Admin SDK'yı başlatır."""
    if not os.path.exists(FIREBASE_KEY_PATH):
        print(f"❌ Firebase anahtar dosyası bulunamadı: {FIREBASE_KEY_PATH}")
        sys.exit(1)

    if not firebase_admin._apps:
        cred = credentials.Certificate(FIREBASE_KEY_PATH)
        firebase_admin.initialize_app(cred)
        print("✅ Firebase Admin SDK başlatıldı")
    else:
        print("ℹ️  Firebase zaten başlatılmış")

    return firestore.client()


def load_sider_data():
    """SIDER JSON veri dosyasını yükler."""
    if not os.path.exists(SIDER_DATA_PATH):
        print(f"❌ SIDER veri dosyası bulunamadı: {SIDER_DATA_PATH}")
        sys.exit(1)

    with open(SIDER_DATA_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    medications = data.get("medications", [])
    print(f"📦 {len(medications)} ilaç verisi yüklendi")
    return data


def batch_upload(db, sider_data):
    """
    SIDER verilerini Firestore'a batch write ile toplu yükler.

    Koleksiyon Yapısı:
    medication_side_effects/
    ├── {drug_name_lowercase}/    (Doküman ID: ilaç adı, küçük harf)
    │   ├── drug_id               (str)
    │   ├── drug_name             (str, Türkçe)
    │   ├── drug_name_en          (str, İngilizce)
    │   ├── atc_code              (str)
    │   ├── category              (str)
    │   ├── side_effects          (list[dict])
    │   │   ├── name              (str)
    │   │   ├── name_en           (str)
    │   │   ├── frequency         (str: very_common|common|uncommon|rare|very_rare)
    │   │   ├── frequency_pct     (float: %)
    │   │   ├── severity          (str: mild|moderate|severe|critical)
    │   │   └── meddra_id         (str)
    │   ├── total_side_effects    (int)
    │   ├── critical_effects      (list[str]: severity=critical olan yan etkiler)
    │   ├── source                (str: "SIDER 4.1")
    │   └── uploaded_at           (str: ISO timestamp)
    """
    medications = sider_data.get("medications", [])
    source_info = sider_data.get("source", "SIDER")

    # Firestore batch — tek seferde max 500 yazma (bizde 15 ilaç, sorun yok)
    batch = db.batch()
    upload_count = 0
    total_effects = 0

    print("\n" + "═" * 60)
    print("  📤 SIDER Batch Upload Başlıyor")
    print("═" * 60)

    for med in medications:
        drug_name = med["drug_name"]
        # Doküman ID: ilaç adı, küçük harf, boşluklar alt çizgi
        doc_id = drug_name.lower().replace(" ", "_").replace("(", "").replace(")", "")

        # Kritik yan etkileri ayıkla
        critical_effects = [
            se["name"]
            for se in med["side_effects"]
            if se.get("severity") == "critical"
        ]

        # Yüksek frekanslı yan etkilerin özeti
        high_freq_effects = [
            se["name"]
            for se in med["side_effects"]
            if se.get("frequency") in ("very_common", "common")
               and se.get("frequency_pct", 0) >= 5.0
        ]

        doc_data = {
            "drug_id": med["drug_id"],
            "drug_name": drug_name,
            "drug_name_en": med["drug_name_en"],
            "atc_code": med["atc_code"],
            "category": med["category"],
            "side_effects": med["side_effects"],
            "total_side_effects": len(med["side_effects"]),
            "critical_effects": critical_effects,
            "high_frequency_effects": high_freq_effects,
            "source": source_info,
            "sider_version": sider_data.get("version", "4.1"),
            "uploaded_at": datetime.utcnow().isoformat(),
        }

        doc_ref = db.collection(COLLECTION_NAME).document(doc_id)
        batch.set(doc_ref, doc_data)

        effect_count = len(med["side_effects"])
        total_effects += effect_count
        critical_count = len(critical_effects)

        # Status emoji
        status = "🔴" if critical_count > 0 else "🟢"
        print(
            f"  {status} {drug_name:<20} │ "
            f"{effect_count} yan etki │ "
            f"{critical_count} kritik │ "
            f"ID: {doc_id}"
        )
        upload_count += 1

    # Batch commit
    print("\n⏳ Firestore'a yazılıyor...")
    batch.commit()

    print("\n" + "═" * 60)
    print(f"  ✅ BATCH UPLOAD TAMAMLANDI")
    print(f"  📊 {upload_count} ilaç yüklendi")
    print(f"  💊 {total_effects} toplam yan etki kaydı")
    print(f"  🗂️  Koleksiyon: {COLLECTION_NAME}")
    print("═" * 60)

    return upload_count


def verify_upload(db):
    """Yüklenen verileri doğrulamak için koleksiyonu sorgular."""
    print("\n🔍 Yükleme doğrulanıyor...")

    docs = db.collection(COLLECTION_NAME).stream()
    doc_list = list(docs)

    print(f"  📁 Koleksiyonda {len(doc_list)} doküman bulundu\n")

    for doc in doc_list:
        data = doc.to_dict()
        drug_name = data.get("drug_name", "?")
        total = data.get("total_side_effects", 0)
        critical = data.get("critical_effects", [])
        category = data.get("category", "?")

        status = "🔴" if critical else "🟢"
        print(
            f"  {status} {drug_name:<20} │ "
            f"{category:<30} │ "
            f"{total} yan etki │ "
            f"Kritik: {', '.join(critical) if critical else '—'}"
        )

    print(f"\n  ✅ Doğrulama tamamlandı: {len(doc_list)} ilaç")
    return len(doc_list)


# ─── Ana Çalıştırma ─────────────────────────────────────────────
if __name__ == "__main__":
    print()
    print("╔══════════════════════════════════════════════════════════╗")
    print("║   Nizam-i Sifa — SIDER Yan Etki Verisi Batch Upload    ║")
    print("║   Kaynak: SIDER (Side Effect Resource) v4.1            ║")
    print("╚══════════════════════════════════════════════════════════╝")
    print()

    # 1. Firebase başlat
    db = initialize_firebase()

    # 2. SIDER verisini yükle
    sider_data = load_sider_data()

    # 3. Batch upload
    count = batch_upload(db, sider_data)

    # 4. Doğrulama
    verify_upload(db)

    print(f"\n🎉 İşlem başarıyla tamamlandı! ({count} ilaç Firestore'a yüklendi)")
    print()

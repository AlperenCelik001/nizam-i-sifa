"""
Nizam-i Sifa — Vertex AI Çıkarım Servisi
===========================================
Vertex AI Gemini modeli ile klinik çıkarım üretme servisi.
"""

import asyncio
import os
from functools import partial

import vertexai
from vertexai.generative_models import GenerativeModel

from config import get_settings


class VertexAIService:
    """Vertex AI çıkarım servis katmanı (singleton)."""

    _instance = None
    _initialized = False

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def initialize(self):
        """Vertex AI istemcisini başlatır."""
        if self._initialized:
            return

        settings = get_settings()

        # GCP credentials ortam değişkenini ayarla
        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = settings.gcp_credentials_path

        vertexai.init(
            project=settings.gcp_project_id,
            location=settings.vertex_ai_location,
        )

        self.model = GenerativeModel("gemini-2.0-flash")
        self._initialized = True
        print("  ✅ Vertex AI servisi başlatıldı (Gemini 2.0 Flash)")

    def _run_sync(self, func, *args, **kwargs):
        """Senkron çağrıları async'e uyarlar."""
        loop = asyncio.get_event_loop()
        return loop.run_in_executor(None, partial(func, *args, **kwargs))

    async def generate_clinical_insight(
        self,
        patient_id: str,
        report_data: dict,
        patient_history: list[dict] | None = None,
        sider_data: dict | None = None,
    ) -> str | None:
        """
        SIDER yan etki verisi entegreli klinik çıkarım üretir.

        Args:
            patient_id: Hasta ID
            report_data: Yeni semptom raporu verileri
            patient_history: Hasta geçmişi (varsa)
            sider_data: SIDER ilaç yan etki verisi (Firestore'dan)

        Returns:
            Türkçe klinik değerlendirme metni (yan etki risk analizi dahil)
        """
        if not self._initialized:
            print("  ⚠️ Vertex AI başlatılmamış, çıkarım atlanıyor.")
            return None

        try:
            # ── Hasta geçmişi formatla ──
            history_text = "Geçmiş veri bulunmuyor."
            if patient_history:
                history_entries = []
                for entry in patient_history[-10:]:
                    history_entries.append(
                        f"  - Tarih: {entry.get('created_at', 'N/A')}, "
                        f"Ağrı: {entry.get('pain_level', 'N/A')}/10, "
                        f"Semptomlar: {entry.get('symptoms', [])}, "
                        f"Yan Etkiler: {entry.get('side_effects', [])}"
                    )
                history_text = "\n".join(history_entries)

            # ── Semptomları formatla ──
            symptoms_text = []
            symptom_names = []
            for s in report_data.get("symptoms", []):
                if isinstance(s, dict):
                    name = s.get("name", "N/A")
                    symptom_names.append(name)
                    symptoms_text.append(
                        f"  - {name} (şiddet: {s.get('severity', 'N/A')})"
                    )
                else:
                    symptom_names.append(str(s))
                    symptoms_text.append(f"  - {s}")
            symptoms_formatted = "\n".join(symptoms_text) if symptoms_text else "Semptom bildirilmedi."

            # ── SIDER bağlamsal veri ──
            sider_context = self._format_sider_context(sider_data, symptom_names)

            prompt = f"""Sen bir Klinik Karar Destek Sistemi (CDSS) yapay zeka asistanısın.
Aşağıdaki hasta verilerini ve SIDER ilaç yan etki veri tabanını birlikte analiz et.
Türkçe olarak kısa, net ve profesyonel bir klinik değerlendirme yaz.

═══════════════════════════════════════════════
## HASTA VERİLERİ
═══════════════════════════════════════════════

### Hasta ID: {patient_id}

### Yeni Rapor:
- Ağrı Seviyesi: {report_data.get('pain_level', 'N/A')}/10
- Bildirilen Semptomlar:
{symptoms_formatted}
- Bildirilen İlaç/Yan Etki: {report_data.get('side_effects', [])}
- Hasta Notları: {report_data.get('notes', 'Yok')}

### Hasta Geçmişi (Son Raporlar):
{history_text}

═══════════════════════════════════════════════
## SIDER İLAÇ YAN ETKİ VERİ TABANI (Bağlamsal Veri)
═══════════════════════════════════════════════
{sider_context}

═══════════════════════════════════════════════
## ANALİZ TALİMATLARI
═══════════════════════════════════════════════

Aşağıdaki analizleri KESİNLİKLE yap ve her birini ayrı başlık altında ver:

### 1. 📊 Genel Durum Değerlendirmesi
Semptomlar iyiye mi kötüye mi gidiyor? (1-2 cümle)

### 2. 💊 SIDER Yan Etki Karşılaştırması
- Hastanın semptomlarını SIDER veri tabanındaki ilacın bilinen yan etkileriyle karşılaştır.
- Eşleşen her semptom için SIDER'daki frekans yüzdesini belirt.
- TOPLAM yan etki riski hesapla: Eşleşen semptomların frekans yüzdelerinin ağırlıklı ortalaması.
- Sonucu şu formatta ver: "⚠️ Yan Etki Riski: %X (Düşük/Orta/Yüksek/Kritik)"
  - %0-15: Düşük Risk
  - %16-35: Orta Risk
  - %36-60: Yüksek Risk
  - %61+: Kritik Risk

### 3. 🚨 Risk Değerlendirmesi
- Kritik risk var mı? Acil müdahale gerekiyor mu?
- SIDER'da "critical" olarak işaretlenmiş yan etkilerle eşleşme var mı?

### 4. 💡 Hekime Öneri
Somut ve uygulanabilir 2-3 öneri ver.

Yanıtını kısa ve öz tut, tıbbi terminoloji kullan ama anlaşılır ol.
Eğer SIDER verisi yoksa, bunu belirt ve genel değerlendirme yap.
"""
            # Senkron generate_content'i executor'da çalıştır
            response = await self._run_sync(self.model.generate_content, prompt)
            return response.text

        except Exception as e:
            import traceback
            print(f"  ⚠️ Vertex AI çıkarım hatası: {type(e).__name__}: {e}")
            traceback.print_exc()
            return None

    def _format_sider_context(
        self,
        sider_data: dict | None,
        patient_symptoms: list[str],
    ) -> str:
        """
        SIDER yan etki verisini Gemini prompt'u için formatlar.

        Hastanın semptomlarıyla eşleşen yan etkileri vurgular.
        """
        if not sider_data:
            return (
                "Bu hasta için kullanılan ilaca ait SIDER verisi bulunamadı.\n"
                "Genel klinik bilgiye dayalı değerlendirme yap."
            )

        drug_name = sider_data.get("drug_name", "Bilinmiyor")
        drug_name_en = sider_data.get("drug_name_en", "")
        category = sider_data.get("category", "")
        atc_code = sider_data.get("atc_code", "")
        side_effects = sider_data.get("side_effects", [])
        critical_effects = sider_data.get("critical_effects", [])

        # Başlık
        context = f"""### İlaç: {drug_name} ({drug_name_en})
- ATC Kodu: {atc_code}
- Kategori: {category}
- Toplam Bilinen Yan Etki: {len(side_effects)}
- Kritik Yan Etkiler: {', '.join(critical_effects) if critical_effects else 'Yok'}

### Bilinen Yan Etkiler (SIDER Veri Tabanı):
"""
        # Yan etkiler bazen liste, bazen dict (kullanıcı raporlarından gelirse) olabilir
        side_effects_list = []
        if isinstance(side_effects, dict):
            # 'update_medication_knowledge' formatı: {"Bulantı": {"count": 1, "frequency": "Yeni Tespit"}}
            for k, v in side_effects.items():
                side_effects_list.append({"name": k, "frequency": v.get("frequency", "?")})
        elif isinstance(side_effects, list):
            side_effects_list = side_effects

        # Hasta semptom isimlerini normalize et (büyük/küçük harf duyarsız)
        normalized_symptoms = [s.lower().strip() for s in patient_symptoms]

        matching_effects = []
        non_matching_effects = []

        for se in side_effects_list:
            if isinstance(se, dict):
                se_name = se.get("name", "")
                freq = se.get("frequency", "?")
                freq_pct = se.get("frequency_pct", 0)
                severity = se.get("severity", "?")
            else:
                se_name = str(se)
                freq = "?"
                freq_pct = 0
                severity = "?"

            se_name_lower = se_name.lower()

            # Semptom eşleşme kontrolü (kısmi eşleşme dahil)
            matched = False
            for ps in normalized_symptoms:
                if (
                    ps in se_name_lower
                    or se_name_lower in ps
                    or any(word in se_name_lower for word in ps.split() if len(word) > 3)
                ):
                    matched = True
                    break

            freq_label = {
                "very_common": "Çok yaygın (≥10%)",
                "common": "Yaygın (1-10%)",
                "uncommon": "Yaygın olmayan (0.1-1%)",
                "rare": "Nadir (0.01-0.1%)",
                "very_rare": "Çok nadir (<0.01%)",
            }.get(freq, freq)

            line = (
                f"  {'🔴 EŞLEŞME →' if matched else '  •'} "
                f"{se_name} | Sıklık: {freq_label} ({freq_pct}%) | "
                f"Şiddet: {severity}"
            )

            if matched:
                matching_effects.append(line)
            else:
                non_matching_effects.append(line)

        # Eşleşenleri önce göster
        if matching_effects:
            context += "\n**⚠️ HASTA SEMPTOMLARIYLA EŞLEŞEN YAN ETKİLER:**\n"
            context += "\n".join(matching_effects)
            context += f"\n\n  → Toplam {len(matching_effects)} semptom SIDER verileriyle eşleşti!\n"

        context += "\n**Diğer Bilinen Yan Etkiler:**\n"
        context += "\n".join(non_matching_effects)

        return context

    async def analyze_treatment_success(
        self,
        patient_id: str,
        trend_data: list[dict],
        prescriptions: list[dict],
    ) -> str | None:
        """
        Tedavi başarısını ve ilaç etkinliğini analiz eder.
        """
        if not self._initialized:
            return None

        try:
            presc_text = "Aktif reçete bulunmuyor."
            if prescriptions:
                presc_text = "\n".join([
                    f"  - İlaç: {p.get('medication_name')}, Doz: {p.get('dosage')}, Notlar: {p.get('notes', '-')}"
                    for p in prescriptions
                ])

            data_text = "\n".join([
                f"  - Tarih: {p.get('date')}, Ağrı: {p.get('pain_level')}, Semptomlar: {p.get('symptoms', [])}"
                for p in trend_data[-15:]
            ])

            prompt = f"""Sen "Nizam-i Sifa" projesinin yapay zeka tabanlı Klinik Karar Destek Asistanısın. 
Görevin, verileri analiz ederek doktora (hekim) rehberlik etmek ve tedavi sürecini optimize etmektir.

## Vaka Analizi: {patient_id}

### Mevcut Tedavi Rejimi:
{presc_text}

### Son 15 Günlük Hasta Bildirimleri:
{data_text}

## 🤖 GEMINI ASİSTAN RAPORU:
1. **💊 TEDAVİ ETKİNLİĞİ:** Mevcut ilaçlar semptomları dindirmede ne derece başarılı? (Spesifik verilere atıf yap).
2. **📈 İYİLEŞME SKORU TAHMİNİ:** Hastanın genel iyileşme trendi % kaçtır?
3. **⚠️ RİSK VE YAN ETKİ ANALİZİ:** Hastanın yeni şikayetleri kullandığı ilaçların yan etkileriyle örtüşüyor mu? (Çakışma analizi).
4. **👨‍⚕️ ÖZEL HEKİM YÖNLENDİRMESİ:** (Kritik Bölüm) Doktorun bir sonraki adımı ne olmalı? (Doz artırımı, ilaç değişimi, ek test veya stabil devam).

Lütfen yanıtını profesyonel, asistan ruhuyla, çözüm odaklı ve Türkçe olarak ver.
"""
            response = await self._run_sync(self.model.generate_content, prompt)
            return response.text

        except Exception as e:
            print(f"  ⚠️ Vertex AI tedavi analizi hatası: {e}")
            return None

    async def generate_detailed_medical_report(
        self,
        patient_id: str,
        reports: list[dict],
    ) -> str | None:
        """
        Şikayet-Çözüm odaklı derin tıbbi rapor üretir.
        """
        if not self._initialized:
            return None

        try:
            report_summary = ""
            for r in reports[:10]:
                report_summary += f"- {r.get('created_at')}: Semptomlar: {r.get('symptoms')}, Notlar: {r.get('notes')}\n"

            prompt = f"""Aşağıdaki hasta raporlarını analiz ederek bir "Şikayet-Çözüm Raporu" hazırla.

## Hasta: {patient_id}
## Geçmiş Raporlar:
{report_summary}

## Analiz Gereksinimleri:
- Ana şikayetlerin kök neden analizi.
- Mevcut belirtilere yönelik geçici ve kalıcı çözüm önerileri.
- Hekimin bir sonraki konsültasyonda sorması gereken kritik sorular.

Kısa, öz ve aksiyon odaklı Türkçe bir rapor sun.
"""
            response = await self._run_sync(self.model.generate_content, prompt)
            return response.text
        except Exception as e:
            print(f"  ⚠️ Vertex AI tıbbi rapor hatası: {e}")
            return None

    async def suggest_medications(
        self,
        patient_id: str,
        patient_history: list[dict],
        active_prescriptions: list[dict],
    ) -> str | None:
        """
        Hastanın mevcut durumuna ve geçmişine göre hekime 2 adet ilaç önerisi sunar.
        """
        if not self._initialized:
            return None

        try:
            history_text = "Geçmiş veri bulunmuyor."
            if patient_history:
                history_text = "\n".join([
                    f"- Tarih: {r.get('created_at', 'N/A')}, Ağrı: {r.get('pain_level', 'N/A')}/10, Semptomlar: {r.get('symptoms', [])}"
                    for r in patient_history[-5:]  # Son 5 rapor
                ])

            presc_text = "Aktif reçete yok."
            if active_prescriptions:
                presc_text = "\n".join([
                    f"- İlaç: {p.get('medication_name')}, Doz: {p.get('dosage')}"
                    for p in active_prescriptions
                ])

            prompt = f"""Sen uzman bir Klinik Karar Destek Asistanısın. Görevin hekime tıbbi tavsiyede bulunmak.
Aşağıdaki hasta geçmişi ve aktif reçeteleri inceleyerek Hekime 2 ADET yeni/farklı İLAÇ ÖNERİSİNDE bulun.
Bu öneriler mevcut ilaçları destekleyici, yan etkileri hafifletici veya genel durumu iyileştirici olabilir.

## Hasta Durumu (ID: {patient_id})

### Son 5 Gündeki Şikayetler/Raporlar:
{history_text}

### Aktif Kullandığı İlaçlar:
{presc_text}

## 📝 2 İLAÇ ÖNERİ FORMU
Lütfen yanıtını AŞAĞIDAKİ GİBİ SADECE TIBBİ ve TEKNİK bir dille, Markdown formatında, 2 hap şeklinde yaz:

**Öneri 1: [İlaç Adı/Etken Madde]**
*   **Gerekçe:** (Neden bu ilaç? Hangi semptoma veya laboratuvar bulgusuna yönelik?)
*   **Olası Etkileşim/Risk:** (Mevcut reçetedeki diğer ilaçlarla bilinen bir çakışması var mı?)

**Öneri 2: [İlaç Adı/Etken Madde]**
*   **Gerekçe:** ...
*   **Olası Etkileşim/Risk:** ...

Uyarı: Hekim son kararı kendi verecektir. Sen sadece analitik çıkarımlar yap.
"""
            response = await self._run_sync(self.model.generate_content, prompt)
            return response.text

        except Exception as e:
            print(f"  ⚠️ Vertex AI ilaç öneri hatası: {e}")
            return None

    async def search_patient_history(self, patient_id: str) -> list[dict]:
        """
        Data Store'dan hasta geçmişini sorgular.
        Şimdilik Firestore'dan çekilen veriler kullanılacak.
        """
        return []


# Singleton erişim
vertex_ai_service = VertexAIService()

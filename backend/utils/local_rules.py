"""
Nizam-i Sifa — Yerel Kritik Semptom Kuralları
=================================================
İnternet bağlantısı gerektirmeyen, kural tabanlı
kritik semptom algılama mantığı.

Bu kurallar Vertex AI çıkarımından ÖNCE çalışır ve
acil durumları anında tespit eder.
"""

from datetime import datetime


# ─── Kritik Semptomlar ──────────────────────────────────────────
CRITICAL_SYMPTOMS = {
    "nefes darlığı",
    "göğüs ağrısı",
    "bilinç kaybı",
    "şiddetli kanama",
    "anafilaksi",
    "felç belirtisi",
    "ciddi alerjik reaksiyon",
    "yüksek ateş",       # >= 39°C bağlamda değerlendirilir
    "konvülsiyon",
    "intihar düşüncesi",
}

# ─── Ciddi Yan Etkiler ─────────────────────────────────────────
SEVERE_SIDE_EFFECTS = {
    "şiddetli döküntü",
    "yüz şişmesi",
    "nefes güçlüğü",
    "kalp çarpıntısı",
    "ciddi bulantı ve kusma",
    "görme kaybı",
    "bilinç bulanıklığı",
}

# ─── Ağrı Eşik Değeri ──────────────────────────────────────────
CRITICAL_PAIN_THRESHOLD = 8  # 0-10 ölçeğinde


def evaluate_critical_symptoms(
    symptoms: list[dict],
    pain_level: int,
    side_effects: list[str] | None = None,
    known_allergies: list[str] | None = None,
    current_medications: list[str] | None = None,
) -> list[dict]:
    """
    Yerel kurallarla kritik semptomları değerlendirir.

    Args:
        symptoms: Semptom listesi [{"name": str, "severity": str, ...}]
        pain_level: Ağrı seviyesi (0-10)
        side_effects: İlaç yan etkileri listesi
        known_allergies: Bilinen alerjiler
        current_medications: Kullanılan ilaçlar

    Returns:
        Tespit edilen alarmlar listesi
    """
    alerts: list[dict] = []
    side_effects = side_effects or []
    known_allergies = known_allergies or []
    current_medications = current_medications or []

    # ── Kural 1: Kritik semptom tespiti ──
    for symptom in symptoms:
        symptom_name = symptom.get("name", "").lower().strip()
        severity = symptom.get("severity", "mild")

        if symptom_name in CRITICAL_SYMPTOMS:
            alerts.append({
                "type": "critical_symptom",
                "severity": "critical",
                "message": f"‼️ KRİTİK SEMPTOM: '{symptom_name}' bildirildi.",
                "details": {"symptom": symptom_name, "reported_severity": severity},
                "timestamp": datetime.utcnow().isoformat(),
            })
        elif severity in ("severe", "critical"):
            alerts.append({
                "type": "severe_symptom",
                "severity": "warning",
                "message": f"⚠️ Şiddetli semptom: '{symptom_name}' — seviye: {severity}.",
                "details": {"symptom": symptom_name, "reported_severity": severity},
                "timestamp": datetime.utcnow().isoformat(),
            })

    # ── Kural 2: Yüksek ağrı seviyesi ──
    if pain_level >= CRITICAL_PAIN_THRESHOLD:
        alerts.append({
            "type": "severe_pain",
            "severity": "critical" if pain_level >= 9 else "warning",
            "message": f"‼️ YÜKSEK AĞRI SEVİYESİ: {pain_level}/10.",
            "details": {"pain_level": pain_level, "threshold": CRITICAL_PAIN_THRESHOLD},
            "timestamp": datetime.utcnow().isoformat(),
        })

    # ── Kural 3: Ciddi yan etki tespiti ──
    for effect in side_effects:
        effect_lower = effect.lower().strip()
        if effect_lower in SEVERE_SIDE_EFFECTS:
            alerts.append({
                "type": "side_effect",
                "severity": "critical",
                "message": f"‼️ CİDDİ YAN ETKİ: '{effect_lower}' bildirildi.",
                "details": {"side_effect": effect_lower},
                "timestamp": datetime.utcnow().isoformat(),
            })

    # ── Kural 4: Alerji uyarısı (basit eşleme) ──
    for allergy in known_allergies:
        allergy_lower = allergy.lower().strip()
        for med in current_medications:
            if allergy_lower in med.lower():
                alerts.append({
                    "type": "allergic_reaction",
                    "severity": "critical",
                    "message": f"‼️ ALERJİ UYARISI: Hasta '{allergy}' alerjisi bilinen, "
                               f"ancak '{med}' kullanıyor!",
                    "details": {"allergy": allergy, "medication": med},
                    "timestamp": datetime.utcnow().isoformat(),
                })

    return alerts

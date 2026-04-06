"""
Nizam-i Sifa — Yerel Kurallar Birim Testleri
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from utils.local_rules import evaluate_critical_symptoms


class TestCriticalSymptomDetection:
    """Kritik semptom tespiti testleri."""

    def test_nefes_darligi_critical(self):
        """Nefes darlığı kritik alarm üretmeli."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "nefes darlığı", "severity": "critical"}],
            pain_level=5,
        )
        assert len(alerts) >= 1
        assert any(a["severity"] == "critical" for a in alerts)
        assert any("nefes darlığı" in a["message"] for a in alerts)

    def test_gogus_agrisi_critical(self):
        """Göğüs ağrısı kritik alarm üretmeli."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "göğüs ağrısı", "severity": "severe"}],
            pain_level=3,
        )
        assert len(alerts) >= 1
        critical_alerts = [a for a in alerts if a["type"] == "critical_symptom"]
        assert len(critical_alerts) == 1

    def test_mild_symptom_no_critical(self):
        """Hafif semptom kritik alarm ÜRETMEMELI."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "baş ağrısı", "severity": "mild"}],
            pain_level=3,
        )
        critical_alerts = [a for a in alerts if a["severity"] == "critical"]
        assert len(critical_alerts) == 0

    def test_severe_pain_threshold(self):
        """Ağrı >= 8 alarm üretmeli."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "kas ağrısı", "severity": "mild"}],
            pain_level=8,
        )
        pain_alerts = [a for a in alerts if a["type"] == "severe_pain"]
        assert len(pain_alerts) == 1

    def test_pain_below_threshold(self):
        """Ağrı < 8 pain alarm ÜRETMEMELI."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "baş ağrısı", "severity": "mild"}],
            pain_level=7,
        )
        pain_alerts = [a for a in alerts if a["type"] == "severe_pain"]
        assert len(pain_alerts) == 0

    def test_severe_side_effect(self):
        """Ciddi yan etki alarm üretmeli."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "baş ağrısı", "severity": "mild"}],
            pain_level=3,
            side_effects=["yüz şişmesi", "kalp çarpıntısı"],
        )
        side_effect_alerts = [a for a in alerts if a["type"] == "side_effect"]
        assert len(side_effect_alerts) == 2

    def test_allergy_medication_interaction(self):
        """Alerji-ilaç etkileşimi alarm üretmeli."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "döküntü", "severity": "moderate"}],
            pain_level=4,
            known_allergies=["Penisilin"],
            current_medications=["Penisilin 500mg"],
        )
        allergy_alerts = [a for a in alerts if a["type"] == "allergic_reaction"]
        assert len(allergy_alerts) == 1
        assert "ALERJİ UYARISI" in allergy_alerts[0]["message"]

    def test_no_allergy_match(self):
        """Alerji eşleşmezse alarm ÜRETMEMELI."""
        alerts = evaluate_critical_symptoms(
            symptoms=[{"name": "baş ağrısı", "severity": "mild"}],
            pain_level=3,
            known_allergies=["Penisilin"],
            current_medications=["Metformin 500mg"],
        )
        allergy_alerts = [a for a in alerts if a["type"] == "allergic_reaction"]
        assert len(allergy_alerts) == 0

    def test_multiple_critical_scenarios(self):
        """Birden fazla kritik durum hepsini algılamalı."""
        alerts = evaluate_critical_symptoms(
            symptoms=[
                {"name": "nefes darlığı", "severity": "critical"},
                {"name": "göğüs ağrısı", "severity": "severe"},
            ],
            pain_level=9,
            side_effects=["yüz şişmesi"],
            known_allergies=["Penisilin"],
            current_medications=["Penisilin 500mg"],
        )
        assert len(alerts) >= 4  # 2 semptom + 1 pain + 1 side effect + 1 allergy

    def test_empty_input(self):
        """Boş giriş alarm ÜRETMEMELI."""
        alerts = evaluate_critical_symptoms(
            symptoms=[],
            pain_level=0,
        )
        assert len(alerts) == 0

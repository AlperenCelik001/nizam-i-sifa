# -*- coding: utf-8 -*-
"""SIDER Integration Full Test — Türkçe karakterlerle."""
import requests
import json

url = "http://localhost:8000/api/v1/reports/process"

# Senaryo: Warfarin kullanan hasta, kanama ve morarma bildiriyor (kritik eşleşme bekleniyor!)
payload = {
    "patient_id": "HASTA-002",
    "symptoms": [
        {"name": "Baş ağrısı", "severity": "moderate"},
        {"name": "Bulantı", "severity": "severe"},
        {"name": "Yorgunluk", "severity": "moderate"},
    ],
    "pain_level": 7,
    "side_effects": ["İlaç: Atorvastatin"],
    "notes": "Kas ağrılarım çok arttı, geceleri uyuyamıyorum",
}

print("Test 2: Atorvastatin + Kas agrisi senaryosu")
print()

try:
    resp = requests.post(url, json=payload, timeout=60)
    data = resp.json()

    with open("C:/nizam-i-sifa/test_output_2.txt", "w", encoding="utf-8") as f:
        f.write("=== SENARYO: Atorvastatin + Bas agrisi, Bulanti, Yorgunluk ===\n")
        f.write(f"HTTP Status: {resp.status_code}\n")
        f.write(f"Report ID: {data.get('report_id')}\n")
        f.write(f"Critical Alerts: {len(data.get('critical_alerts', []))}\n\n")
        
        if data.get("critical_alerts"):
            f.write("--- CRITICAL ALERTS ---\n")
            for a in data["critical_alerts"]:
                f.write(f"  {json.dumps(a, ensure_ascii=False)}\n")
            f.write("\n")
        
        f.write("=== AI CLINICAL INSIGHT ===\n\n")
        f.write(data.get("ai_insight", "No insight") or "No insight")
        f.write("\n")

    print(f"HTTP {resp.status_code} - OK")
    print(f"Alerts: {len(data.get('critical_alerts', []))}")
    ai = data.get("ai_insight", "")
    if ai:
        # Print first 300 chars safely
        safe_text = ai[:300].encode('ascii', errors='replace').decode('ascii')
        print(safe_text)
    print(f"\nFull output saved to test_output_2.txt")

except Exception as e:
    print(f"Error: {e}")

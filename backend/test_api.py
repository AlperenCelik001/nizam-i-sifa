import requests
import json

print("--- DOCTORS ---")
r_docs = requests.get("http://127.0.0.1:8000/api/v1/doctors")
print(json.dumps(r_docs.json(), indent=2, ensure_ascii=False))

print("\n--- AVAILABILITY ---")
r_avail = requests.get("http://127.0.0.1:8000/api/v1/doctor/6c979245-e2ae-4c97-b311-265e63d60b1a/availability?date=2026-03-10")
print(json.dumps(r_avail.json(), indent=2, ensure_ascii=False))

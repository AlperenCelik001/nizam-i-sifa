"""
Nizam-i Sifa — Reçete Şemaları
"""

from datetime import datetime
from pydantic import BaseModel, Field

class PrescriptionCreate(BaseModel):
    """Yeni reçete atama modeli."""
    patient_id: str = Field(..., description="Hasta ID")
    doctor_id: str = Field(..., description="İlacı yazan Hekim ID")
    medication_name: str = Field(..., description="İlaç adı")
    dosage: str = Field(default="Bilinmiyor", description="Kullanım dozu")
    notes: str | None = Field(default=None, description="Hekim notları")

class PrescriptionResponse(PrescriptionCreate):
    """Reçete yanıt modeli."""
    prescription_id: str
    created_at: datetime
    active: bool = True

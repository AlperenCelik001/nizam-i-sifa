# Nizam-i Sifa Backend — Docker Image
# Google Cloud Run için optimize edilmiş Python 3.12 slim image.

FROM python:3.12-slim

# Çalışma dizini
WORKDIR /app

# Sistem bağımlılıkları (firebase-admin için)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Python bağımlılıklarını kopyala ve kur
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Uygulama dosyalarını kopyala
COPY . .

# Cloud Run PORT değişkenini kullan (varsayılan 8080)
ENV PORT=8080

# Uygulama başlatma
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT}

#!/usr/bin/env pwsh
# ================================================================
# Nizam-i Sifa — Google Cloud Run Deploy Scripti
# ================================================================
# Kullanim: .\scripts\deploy_cloudrun.ps1
# ================================================================

$PROJECT_ID  = "nizam-i-sifa-90400"
$REGION      = "europe-west1"
$SERVICE     = "nizam-i-sifa-api"
$IMAGE       = "gcr.io/$PROJECT_ID/$SERVICE"

Write-Host ""
Write-Host "🚀 Nizam-i Sifa API — Cloud Run Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Proje : $PROJECT_ID"
Write-Host "   Bölge  : $REGION"
Write-Host "   Servis : $SERVICE"
Write-Host ""

# 1) gcloud aktif proje ayarla
Write-Host "⚙️  GCP projesi ayarlanıyor..." -ForegroundColor Yellow
gcloud config set project $PROJECT_ID

# 2) Docker image build et ve GCR'ye push et
Write-Host ""
Write-Host "🐳 Docker image build ediliyor..." -ForegroundColor Yellow
gcloud builds submit --tag $IMAGE ./backend

# 3) Cloud Run servisini deploy et
Write-Host ""
Write-Host "☁️  Cloud Run'a deploy ediliyor..." -ForegroundColor Yellow
gcloud run deploy $SERVICE `
    --image $IMAGE `
    --platform managed `
    --region $REGION `
    --allow-unauthenticated `
    --set-env-vars "GCP_PROJECT_ID=$PROJECT_ID,VERTEX_AI_LOCATION=us-central1,DEBUG=false" `
    --set-secrets "FIREBASE_KEY=nizam-firebase-key:latest,GCP_KEY=nizam-gcp-key:latest" `
    --memory 512Mi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 3

Write-Host ""
Write-Host "✅ Deploy tamamlandı!" -ForegroundColor Green
Write-Host "📎 URL: https://$SERVICE-$(gcloud config get-value project).run.app" -ForegroundColor Green

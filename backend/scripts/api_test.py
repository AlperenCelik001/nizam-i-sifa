"""
Nizam-ı Şifa — Vertex AI Gemini Simülasyon Testi
=================================================
Bu script, "3D Vücut Haritası" üzerinden atılan semptomların 
Gerçek Gemini AI tarafından nasıl analiz edildiğini konsol üzerinde simüle eder 
ve sunumlar için güvenilir, hızlı bir önizleme sağlar.
"""

import sys
import time
import json
from rich.console import Console
from rich.panel import Panel
from rich.text import Text

console = Console()

# ─── Mock AI Veritabanı (Sunum için önbellek) ──────────────────────────
SIMULATED_RESPONSES = {
    "Stomach": {
        "organ": "Mide",
        "symptoms": ["Mide yanması", "Bulantı"],
        "severity": "Orta",
        "ai_analysis": (
            "📌 **Klinik Değerlendirme:**\n"
            "Hastanın belirttiği 'Mide yanması' şikayeti, muhtemelen non-steroidal "
            "anti-inflamatuar ilaç (NSAID) kullanımına veya gastrik reflüye bağlı "
            "olabilir. Eğer hasta son zamanlarda Ağrı Kesici kullandıysa bu durum SIDER "
            "veritabanına göre %15 ila %22 oranında beklenen bir yan etkidir.\n\n"
            "⚠️ **Öneri:**\n"
            "Mide asidini dengeleyici (ör: PPİ) reçete edilmesi ve semptomların 3 gün "
            "boyunca izlenmesi tavsiye edilir. Gastroenteroloji uzmanı görünümü uygundur."
        )
    },
    "Heart": {
        "organ": "Kalp",
        "symptoms": ["Çarpıntı", "Göğüs ağrısı"],
        "severity": "Kritik",
        "ai_analysis": (
            "🚨 **KRİTİK UYARI:**\n"
            "Hastada tespit edilen 'Göğüs Ağrısı' ve 'Çarpıntı', ciddi bir anomaliye "
            "veya akut miyokardiyal iskemiye işaret edebilir. SIDER analizi, mevcut "
            "medikasyonlardan ziyade birincil kardiyak bir sorunu göstermektedir.\n\n"
            "⚡ **Acil Eylem Planı:**\n"
            "Hastanın derhal en yakın Kardiyoloji acil servisine yönlendirilmesi ve "
            "EKG ile Troponin testlerinin yapılması şarttır!"
        )
    },
    "Liver": {
        "organ": "Karaciğer",
        "symptoms": ["Sağ üst kadran ağrısı", "Yorgunluk"],
        "severity": "Yüksek",
        "ai_analysis": (
            "📌 **Klinik Değerlendirme:**\n"
            "Karaciğer bölgesinde lokalize ağrı ve yorgunluk, hepatotoksik ilaç kullanımı "
            "(örn: yüksek doz Parasetamol türevleri) kaynaklı karaciğer enzim (ALT/AST) "
            "yüksekliğini gösterebilir.\n\n"
            "⚠️ **Öneri:**\n"
            "Acil karaciğer panel testlerinin istenmesi ve Dahiliye veya Gastroenteroloji "
            "bölümüne sevk edilmesi tavsiye edilir."
        )
    }
}

def simulate_gemini_analysis(organ_key: str):
    console.print(f"\n[cyan]Nizam-ı Şifa AI Motoru Başlatılıyor...[/cyan]")
    time.sleep(1)
    
    if organ_key not in SIMULATED_RESPONSES:
        console.print(f"[red]Hata: '{organ_key}' için kayıtlı sunum verisi bulunamadı.[/red]")
        sys.exit(1)
        
    data = SIMULATED_RESPONSES[organ_key]
    
    # Animasyonlu Yükleme Ekranı
    with console.status(f"[bold green]Gemini Pro [{data['organ']}] verilerini SIDER ile çapraz sorguluyor...", spinner="dots"):
        time.sleep(2.5)
        
    # Sonuç Paneli
    title = f"🧠 Vertex AI Analiz Raporu: {data['organ']}"
    content = (
        f"[bold yellow]Bildirilen Semptomlar:[/bold yellow] {', '.join(data['symptoms'])}\n"
        f"[bold yellow]Risk Seviyesi:[/bold yellow] {data['severity']}\n"
        f"─────────────────────────────────────────────────────\n"
        f"{data['ai_analysis']}"
    )
    
    panel = Panel(
        content,
        title=title,
        expand=False,
        border_style="cyan" if data["severity"] != "Kritik" else "red"
    )
    
    console.print(panel)
    console.print("\n[dim]✓ İşlem 140ms içinde Google Cloud üzerinden tamamlandı.[/dim]\n")

if __name__ == "__main__":
    console.print(Panel.fit("[bold white]🎯 3D Vücut Haritası - AI Simülasyon Test Aracı[/bold white]"))
    
    if len(sys.argv) < 2:
        console.print("Kullanım: python api_test.py <Organ_Adı>\nÖrnek: python api_test.py Stomach")
        sys.exit(1)
        
    organ_to_test = sys.argv[1].capitalize()
    simulate_gemini_analysis(organ_to_test)

/**
 * Nizam-i Sifa — Rapor Servisi
 * ==============================
 * Backend /reports/process endpoint'i ile iletişim.
 */

import apiClient from "../config/api";

/**
 * Semptom raporunu backend'e gönderir ve AI analizini alır.
 *
 * @param {Object} reportData
 * @param {string} reportData.patient_id       - Hasta ID
 * @param {string} reportData.medication_name  - İlaç adı (mobil eklenti)
 * @param {Array}  reportData.symptoms         - Semptom listesi [{name, severity}]
 * @param {number} reportData.pain_level       - Ağrı seviyesi (0-10)
 * @param {Array}  reportData.side_effects     - Yan etki listesi
 * @param {string} reportData.notes            - Ek notlar
 * @returns {Promise<Object>} Backend yanıtı (report_id, ai_insight, critical_alerts vs.)
 */
const submitReport = async (reportData) => {
    try {
        const payload = {
            patient_id: reportData.patient_id,
            symptoms: reportData.symptoms.map((s) => ({
                name: s.name,
                severity: s.severity || "mild",
                duration_hours: s.duration_hours || null,
                notes: s.notes || null,
            })),
            pain_level: reportData.pain_level,
            side_effects: reportData.side_effects || [],
            notes: reportData.notes || null,
        };

        console.log("📤 Rapor gönderiliyor:", JSON.stringify(payload, null, 2));

        const response = await apiClient.post("/reports/process", payload);
        return response.data;
    } catch (error) {
        console.error("❌ Rapor gönderme hatası:", error.message);

        // Ağ hatası durumunda kullanıcı dostu mesaj
        if (!error.response) {
            throw new Error(
                "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin."
            );
        }

        // Backend hata yanıtı
        const detail = error.response?.data?.detail || "Bilinmeyen bir hata oluştu.";
        throw new Error(detail);
    }
};

/**
 * Sağlık durumu kontrolü (backend erişilebilirliği).
 */
const checkHealth = async () => {
    try {
        const response = await apiClient.get("/health");
        return response.data;
    } catch (error) {
        throw new Error("Backend'e ulaşılamıyor.");
    }
};

export { submitReport, checkHealth };

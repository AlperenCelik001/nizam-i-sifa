/**
 * Nizam-i Sifa — API Konfigürasyonu
 * ===================================
 * Backend bağlantı ayarları.
 *
 * NOT: Android Emülatör → localhost = 10.0.2.2
 *      iOS Simülatör   → localhost = 127.0.0.1
 *      Gerçek Cihaz     → Bilgisayarın LAN IP adresi
 */

import { Platform } from "react-native";
import axios from "axios";

// ─── Backend Base URL ─────────────────────────────────────────────
const getBaseUrl = () => {
    // Yerel Ağ İP Adresi (Bilgisayar ile aynı Wi-Fi)
    return 'http://172.16.96.187:8000/api/v1';
};

// ─── Axios Instance ───────────────────────────────────────────────
const apiClient = axios.create({
    baseURL: getBaseUrl(),
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
    },
});

// ─── Request / Response Interceptors ──────────────────────────────
apiClient.interceptors.request.use(
    (config) => {
        console.log(`📡 [API] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => {
        console.log(`✅ [API] ${response.status} — ${response.config.url}`);
        return response;
    },
    (error) => {
        const status = error.response?.status || "NETWORK_ERROR";
        console.error(`❌ [API] ${status} — ${error.config?.url}`);
        return Promise.reject(error);
    }
);

export default apiClient;
export { getBaseUrl };

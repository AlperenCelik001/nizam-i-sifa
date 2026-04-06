import axios from 'axios';
import { auth } from '../config/firebase';

// Ngrok adresin (Terminalindeki en güncel adresi buraya yapıştırdığından emin ol)
// Veya telefon ve bilgisayar aynı Wi-Fi ağındaysa, bilgisayarın Yerel IP adresini kullanabiliriz:
const EXPO_PUBLIC_API_URL = 'https://bifoliate-dalia-uninstructively.ngrok-free.dev';

const api = axios.create({
    baseURL: `${EXPO_PUBLIC_API_URL}/api/v1`,
    headers: {
        'Content-Type': 'application/json',
        // İŞTE KRİTİK DÜZELTME: Ngrok'un uyarı sayfasını atlayıp direkt JSON verisine ulaşmanı sağlar
        'ngrok-skip-browser-warning': 'true',
    },
    timeout: 10000, // 10 saniye sonra bağlantı zaman aşımına uğrar
});

// Firebase Auth Token'ı her isteğe otomatik ekleyen ara yazılım (Interceptor)
api.interceptors.request.use(
    async (config) => {
        try {
            if (auth.currentUser) {
                const token = await auth.currentUser.getIdToken();
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            }
        } catch (error) {
            console.error('Auth token hatası:', error);
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
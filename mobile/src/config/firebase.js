/**
 * Nizam-i Sifa — Firebase Konfigürasyonu
 * ========================================
 * 🔥 GARANTİ ÇÖZÜM:
 * Auth için Firebase Compat (v8 stili) kullanıldı.
 * Firestore için modern modüler yapı tutuldu.
 * Bu sayede Metro Bundler'ın `auth has not been registered` 
 * hatasından %100 kaçınılır.
 */

import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCSoSA7x6P8AVMBTf1Snkt-2ZBC9mSouD8",
    authDomain: "nizam-i-sifa-90400.firebaseapp.com",
    projectId: "nizam-i-sifa-90400",
    storageBucket: "nizam-i-sifa-90400.firebasestorage.app",
    messagingSenderId: "682528237849",
    appId: "1:682528237849:web:c3780bb15d7f5fb9b7bd88",
    measurementId: "G-Z6Q9KTKKNB",
};

// Uygulamayı compat üzerinden başlat
let app;
if (firebase.apps.length === 0) {
    app = firebase.initializeApp(firebaseConfig);
} else {
    app = firebase.app();
}

// Auth'u compat üzerinden al (Hata çıkaran modüler getAuth yerine)
const auth = firebase.auth();

// Firestore'u modüler tut (diğer ekranlar bozulmasın diye)
const db = getFirestore(app);

export { app, auth, db };

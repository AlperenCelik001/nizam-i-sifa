/**
 * Nizam-i Sifa — Sabitler (Constants)
 * =====================================
 * Semptom listeleri, şiddet seviyeleri, ilaç adları vb.
 */

// ─── Semptom Listesi (Türkçe) ─────────────────────────────────────
const SYMPTOMS = [
    { id: "bas_agrisi", label: "Baş Ağrısı", icon: "head-flash-outline" },
    { id: "bulanti", label: "Bulantı", icon: "emoticon-sick-outline" },
    { id: "kusma", label: "Kusma", icon: "water-alert-outline" },
    { id: "ishal", label: "İshal", icon: "stomach" },
    { id: "yorgunluk", label: "Yorgunluk", icon: "sleep" },
    { id: "ates", label: "Ateş", icon: "thermometer-alert" },
    { id: "dokuntuler", label: "Döküntüler", icon: "hand-extended-outline" },
    { id: "nefes_darligi", label: "Nefes Darlığı", icon: "lungs" },
    { id: "odem", label: "Ödem (Şişlik)", icon: "water-outline" },
    { id: "carpinti", label: "Çarpıntı", icon: "heart-pulse" },
    { id: "kas_agrisi", label: "Kas Ağrısı", icon: "arm-flex-outline" },
    { id: "halsizlik", label: "Halsizlik", icon: "human-handsdown" },
    { id: "uyku_bozuklugu", label: "Uyku Bozukluğu", icon: "moon-waning-crescent" },
    { id: "istah_kaybi", label: "İştah Kaybı", icon: "food-off-outline" },
    { id: "gorme_bulanikligi", label: "Görme Bulanıklığı", icon: "eye-off-outline" },
];

// ─── Şiddet Seviyeleri ────────────────────────────────────────────
const SEVERITY_LEVELS = [
    { value: "mild", label: "Hafif", color: "#2ED573" },
    { value: "moderate", label: "Orta", color: "#FFA502" },
    { value: "severe", label: "Şiddetli", color: "#FF6348" },
    { value: "critical", label: "Kritik", color: "#FF4757" },
];

// ─── Yaygın İlaç Adları (Demo) ────────────────────────────────────
const COMMON_MEDICATIONS = [
    "Metformin",
    "Aspirin",
    "Ibuprofen",
    "Paracetamol",
    "Amoxicillin",
    "Omeprazol",
    "Losartan",
    "Atorvastatin",
    "Metoprolol",
    "Lansoprazol",
    "Ciprofloksasin",
    "Prednizolon",
    "Warfarin",
    "Fluoksetin",
    "Diklofenak",
];

// ─── Simüle Hasta ID'leri (Auth Bypass) ───────────────────────────
const DEMO_PATIENTS = [
    { id: "HASTA-001", name: "Demo Hasta 1" },
    { id: "HASTA-002", name: "Demo Hasta 2" },
    { id: "HASTA-003", name: "Demo Hasta 3" },
];

export { SYMPTOMS, SEVERITY_LEVELS, COMMON_MEDICATIONS, DEMO_PATIENTS };

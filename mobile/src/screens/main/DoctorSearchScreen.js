/**
 * Nizam-i Sifa — Hekim Bul / İnteraktif Vücut Haritası
 * =======================================================
 * SVG tabanlı tıklanabilir insan vücudu organları.
 * Her organa dokunulduğunda uygun uzman listesi gösterilir.
 * MHRS yönlendirmesi ve Firestore kayıt entegrasyonu.
 */

import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, Animated, Linking, Modal } from "react-native";
import Svg, { Path, G, Rect, Circle } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../../config/firebase";
import api from "../../services/api";
import HumanBodyModelWrapper from "../../components/HumanBodyModel";

const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    border: "#1E3A5F",
    teal: "#4ECDC4",
    tealFade: "rgba(78,205,196,0.15)",
    orange: "#FF6B35",
    orangeFade: "rgba(255,107,53,0.15)",
    red: "#EF4444",
    purple: "#8B5CF6",
    green: "#22C55E",
    text: "#FFFFFF",
    muted: "#5A7EA0",
    sub: "#A0C0DC",
    bodyBase: "#1A2D45",
    bodyHighlight: "rgba(78,205,196,0.25)",
    bodySelected: "rgba(78,205,196,0.5)",
    organDefault: "#1E3A5F",
    organHover: "#4ECDC4",
};

const ORGANS = [
    // --- İÇ ORGANLAR ---
    { id: "brain", label: "Beyin", emoji: "🧠", color: "#8B5CF6", specialists: ["Nöroloji", "Beyin ve Sinir Cerrahisi", "Psikiyatri"], symptoms: ["Baş ağrısı", "Migren", "Baş dönmesi", "Unutkanlık", "Epilepsi"], mhrsCode: "NÖROLOJİ" },
    { id: "eye", label: "Göz", emoji: "👁️", color: "#06B6D4", specialists: ["Göz Hastalıkları"], symptoms: ["Görme bulanıklığı", "Göz ağrısı", "Kanlanma"], mhrsCode: "GÖZ HASTALIKLARI" },
    { id: "ear", label: "Kulak", emoji: "👂", color: "#F59E0B", specialists: ["Kulak Burun Boğaz"], symptoms: ["İşitme kaybı", "Çınlama", "Denge Kaybı"], mhrsCode: "KULAK BURUN BOĞAZ HASTALIKLARI" },
    { id: "throat", label: "Boğaz / Burun", emoji: "🗣️", color: "#EC4899", specialists: ["Kulak Burun Boğaz"], symptoms: ["Boğaz Ağrısı", "Yutkunma Zorluğu", "Burun Tıkanıklığı"], mhrsCode: "KULAK BURUN BOĞAZ HASTALIKLARI" },
    { id: "dental", label: "Diş ve Çene", emoji: "🦷", color: "#FDE047", specialists: ["Ağız, Diş ve Çene Cerrahisi", "Diş Hekimliği"], symptoms: ["Diş Ağrısı", "Diş Eti Kanaması", "Çene Eklem Ağrısı"], mhrsCode: "DİŞ HEKİMLİĞİ (GENEL DİŞ)" },
    { id: "heart", label: "Kalp / Göğüs Sıkışması", emoji: "❤️", color: "#EF4444", specialists: ["Kardiyoloji", "Göğüs Hastalıkları"], symptoms: ["Göğüs Ağrısı", "Çarpıntı", "Nefes Darlığı"], mhrsCode: "KARDİYOLOJİ" },
    { id: "lung", label: "Akciğer / Solunum", emoji: "🫁", specialists: ["Göğüs Hastalıkları", "Dahiliye"], symptoms: ["Öksürük", "Nefes Darlığı", "Balgam", "Hırıltı", "Göğüste Batma"], mhrsCode: "GÖĞÜS HASTALIKLARI" },
    { id: "stomach", label: "Mide", emoji: "🍲", specialists: ["Gastroenteroloji", "Dahiliye"], symptoms: ["Mide Bulantısı", "Yanma", "Hazımsızlık", "Kramp"], mhrsCode: "GASTROENTEROLOJİ" },
    { id: "liver", label: "Karaciğer / Safra K.", emoji: "🟤", specialists: ["Gastroenteroloji", "Genel Cerrahi"], symptoms: ["Karın Ağrısı (Sağ Üst)", "Sarılık", "Şişkinlik"], mhrsCode: "GASTROENTEROLOJİ" },
    { id: "intestine", label: "Bağırsaklar / Alt Karın", emoji: "🧶", specialists: ["Gastroenteroloji", "Dahiliye"], symptoms: ["İshal", "Kabızlık", "Gaz Sancısı"], mhrsCode: "GASTROENTEROLOJİ" },
    { id: "kidney", label: "Böbrekler / İdrar Yolları", emoji: "🫘", specialists: ["Üroloji", "Nefroloji"], symptoms: ["Yan Ağrısı", "İdrarda Kan", "Sık İdrar"], mhrsCode: "ÜROLOJİ" },

    // Eklemler & Kemikler
    { id: "bone_arm", label: "Kol Kemiği (Humerus/Radius)", emoji: "💪", specialists: ["Ortopedi ve Travmatoloji"], symptoms: ["Kemik Sızlaması", "Kırık Şüphesi", "Kolda Güç Kaybı"], mhrsCode: "ORTOPEDİ VE TRAVMATOLOJİ" },
    { id: "bone_shin", label: "Kaval Kemiği (Tibia)", emoji: "🦵", specialists: ["Ortopedi ve Travmatoloji"], symptoms: ["Alt Bacak Ağrısı", "Çatlak", "Shin Splints"], mhrsCode: "ORTOPEDİ VE TRAVMATOLOJİ" },
    { id: "bone_pelvis", label: "Leğen Kemiği / Kalça", emoji: "🦴", specialists: ["Ortopedi ve Travmatoloji", "Fizik Tedavi"], symptoms: ["Kalça Ağrısı", "Kasık Ağrısı", "Yürüme Zorluğu"], mhrsCode: "ORTOPEDİ VE TRAVMATOLOJİ" },

    // Spesifik Sinirler / Kaslar
    { id: "nerve_sciatic", label: "Siyatik Siniri / Bel-Bacak Vuran Ağrı", emoji: "⚡", specialists: ["Ortopedi ve Travmatoloji", "Nöroloji", "Beyin ve Sinir Cerrahisi", "Fizik Tedavi"], symptoms: ["Bele ve Bacağa Vuran Ağrı", "Uyuşma", "Yanma"], mhrsCode: "NÖROLOJİ" },
    { id: "muscle_arm", label: "Kol Kasları / Omuz", emoji: "💪", specialists: ["Ortopedi", "Fizik Tedavi"], symptoms: ["Kolda Ağrı", "Güç Kaybı", "Omuz Tutulması", "Kas Yırtığı"], mhrsCode: "ORTOPEDİ VE TRAVMATOLOJİ" },
    { id: "muscle_leg", label: "Bacak Kasları / Diz", emoji: "🦵", specialists: ["Ortopedi", "Fizik Tedavi", "Kalp ve Damar Cerrahisi"], symptoms: ["Bacak Ağrısı", "Kramp", "Diz Sızısı", "Lif Kopması"], mhrsCode: "ORTOPEDİ VE TRAVMATOLOJİ" },
    { id: "spine", label: "Omurga / Boyun / Bel / Sırt", emoji: "🦴", specialists: ["Beyin ve Sinir Cerrahisi", "Fizik Tedavi", "Ortopedi"], symptoms: ["Boyun Fıtığı", "Bel Fıtığı", "Sırt Ağrısı", "Duruş Bozukluğu"], mhrsCode: "BEYİN VE SİNİR CERRAHİSİ" },

    // Genel Dış
    { id: "skin", label: "Dış Yüzey / Deri Katmanı", emoji: "🩹", color: "#FCD34D", specialists: ["Dermatoloji"], symptoms: ["Kızarıklık", "Kaşıntı", "Yara", "Döküntü", "Benlerde Değişim"], mhrsCode: "DERMATOLOJİ" },
    { id: "muscle_chest", label: "Göğüs ve Karın Kasları", emoji: "💪", color: "#10B981", specialists: ["Fizik Tedavi", "Dahiliye"], symptoms: ["Gövdede Kas Ağrısı", "Batma", "Gerilme"], mhrsCode: "FİZİK TEDAVİ VE REHABİLİTASYON" }
];

const HEAD_SUB_REGIONS = ["brain", "eye", "ear", "throat", "dental"];

// React Native SVG BodyMap kaldırıldı, 3D Canvas kullanılıyor.

// ─── Uzman Kartı ──────────────────────────────────────────────────────────
const SpecialistCard = ({ spec, rank }) => (
    <View style={[styles.specCard, rank === 0 && styles.specCardTop]}>
        <View style={[styles.specRank, { backgroundColor: rank === 0 ? COLORS.teal : COLORS.border }]}>
            <Text style={[styles.specRankText, { color: rank === 0 ? COLORS.bg : COLORS.muted }]}>
                {rank + 1}
            </Text>
        </View>
        <Text style={styles.specName}>{spec}</Text>
        {rank === 0 && <Text style={styles.specBadge}>⭐ Önerilen</Text>}
    </View>
);

// ─── Ana Ekran ────────────────────────────────────────────────────────────
const DoctorSearchScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    const [selectedOrganId, setSelectedOrganId] = useState(null);
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [textComplaint, setTextComplaint] = useState("");
    const [showResults, setShowResults] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [showHeadModal, setShowHeadModal] = useState(false);

    const organ = selectedOrganId ? ORGANS.find((o) => o.id === selectedOrganId) : null;

    // --- NLP Tabanlı Zeki Semptom Analizcisi (Basit) ---
    const analyzeTextAndSelectOrgan = (text) => {
        const lowerText = text.toLowerCase();
        let foundOrgan = null;

        if (lowerText.includes("karın") || lowerText.includes("mide") || lowerText.includes("bulantı")) {
            foundOrgan = "stomach";
        } else if (lowerText.includes("kalp") || lowerText.includes("göğsüm") || lowerText.includes("çarpıntı")) {
            foundOrgan = "heart";
        } else if (lowerText.includes("baş") || lowerText.includes("migren") || lowerText.includes("beyin")) {
            foundOrgan = "brain";
        } else if (lowerText.includes("boğaz") || lowerText.includes("yutkunma") || lowerText.includes("enfeksiyon")) {
            foundOrgan = "throat";
        } else if (lowerText.includes("siyatik") || lowerText.includes("kalça")) {
            foundOrgan = "nerve_sciatic";
        } else if (lowerText.includes("kaval")) {
            foundOrgan = "bone_shin";
        } else if (lowerText.includes("bacak") || lowerText.includes("lif") || lowerText.includes("kramp")) {
            foundOrgan = "muscle_leg"; // Simplified for 2D map
        } else if (lowerText.includes("kol") || lowerText.includes("humerus")) {
            foundOrgan = "bone_arm";
        } else if (lowerText.includes("deri") || lowerText.includes("kızarıklık") || lowerText.includes("kaşıntı")) {
            foundOrgan = "skin"; // Still relevant for general area
        } else if (lowerText.includes("nefes") || lowerText.includes("akciğer") || lowerText.includes("öksürük")) {
            foundOrgan = "lung";
        } else if (lowerText.includes("bel") || lowerText.includes("omurga") || lowerText.includes("sırt")) {
            foundOrgan = "spine"; // Still relevant for general area
        }

        if (foundOrgan) {
            setSelectedOrganId(foundOrgan);
            Alert.alert("Yapay Zeka Analizi 🤖", `Şikayetiniz analiz edildi ve 2D haritada '${ORGANS.find(o => o.id === foundOrgan).label}' bölgesi tespit edildi.`);
        }
    };

    // --- Jüri Gösterimi İçin Otomatik "Dinleme & Yazma" Simülasyonu ---
    const simulateVoiceCommand = () => {
        if (isListening) return;
        setIsListening(true);
        setTextComplaint("");
        setSelectedOrganId(null);

        const demoSentences = [
            "Dünden beri karnım felaket ağrıyor ve midem bulanıyor.",
            "Son zamanlarda merdiven çıkarken kalbimde çarpıntı hissediyorum.",
            "Halı saha maçında sağ bacağıma kramp girdi ve lifim koptu sanırım.",
            "Sabah uyandığımdan beri şiddetli migren ve baş ağrım var."
        ];

        const targetSentence = demoSentences[Math.floor(Math.random() * demoSentences.length)];
        let currentText = "";
        let index = 0;

        const interval = setInterval(() => {
            currentText += targetSentence[index];
            setTextComplaint(currentText);
            index++;

            if (index >= targetSentence.length) {
                clearInterval(interval);
                setIsListening(false);
                setTimeout(() => analyzeTextAndSelectOrgan(targetSentence), 600);
            }
        }, 60); // Yazma hızı
    };

    const handleOrganSelect = async (id) => {
        // Eğer seçilen bölge head/kafa (yani brain ise) alt modalı aç
        if (id === 'brain' || id === 'head') {
            setShowHeadModal(true);
            return;
        }

        setSelectedOrganId(id);
        setSelectedSymptoms([]);
        setShowResults(false);

        const selectedOrg = ORGANS.find(o => o.id === id);
        if (selectedOrg) {
            // Kullanıcıya seçilen bölge ve yönlendirilen uzmanlıklar hakkında Geri Bildirim veriyoruz
            const regionName = selectedOrg.label.split(' / ')[0];
            const specialistsStr = selectedOrg.specialists.join(" / ");
            Alert.alert(`${regionName} Bölgesi Seçildi`, `Yönlendirme:\n${specialtiesStr}`);

            try {
                await api.post("/api/v1/reports/process", {
                    patient_id: user ? user.uid : "3D_MODEL_GUEST",
                    medication_name: "",
                    symptoms: [{ name: `${selectedOrg.label} Rahatsızlığı`, severity: "moderate" }],
                    pain_level: 5,
                    notes: "3D Vücut Haritası Üzerinden Seçildi"
                });
                console.log("Organ / Bölge seçimi başarıyla API'ye iletildi:", selectedOrg.label);
            } catch (e) {
                console.warn("Organ seçimi backend iletim hatası:", e);
            }
        }
    };

    const handleHeadSubSelect = async (id) => {
        setShowHeadModal(false);
        handleOrganSelect(id);
    };

    const toggleSymptom = (s) => {
        setSelectedSymptoms((prev) =>
            prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
        );
    };

    const handleSearch = async () => {
        if (!selectedOrganId && !textComplaint.trim()) {
            Alert.alert("Bilgi Eksik", "Lütfen vücut bölgesi seçin veya şikayetinizi yazın.");
            return;
        }
        setShowResults(true);

        // Firestore'a kaydet
        if (user && organ) {
            setSaving(true);
            try {
                await addDoc(collection(db, "symptom_searches"), {
                    userId: user.uid,
                    organ: organ.label,
                    organId: organ.id,
                    symptoms: selectedSymptoms,
                    textComplaint: textComplaint.trim() || null,
                    suggestedSpecialists: organ.specialists,
                    createdAt: serverTimestamp(),
                });
            } catch (e) {
                console.warn("Firestore kayıt hatası:", e);
            } finally {
                setSaving(false);
            }
        }
    };

    const openMHRS = () => {
        // Önceden MHRS web sitesini açıyordu: Linking.openURL(url)
        // Artık Native Randevu sistemine gidiyoruz.
        navigation.navigate("AppointmentBooking", {
            specialtyCode: organ?.mhrsCode,
            specialists: organ?.specialists
        });
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* ── Başlık ────────────────────────────────────── */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>🩺 Hekim Bul</Text>
                    <Text style={styles.headerSub}>
                        Vücut haritasına dokunarak acıyan bölgeyi seçin, size en uygun uzmanı bulalım.
                    </Text>
                </View>

                {/* ── SVG Vücut Haritası ────────────────────────── */}
                <View style={styles.mapSection}>
                    <Text style={styles.sectionLabel}>Ağrıyan / Rahatsız Bölgeyi Seçin</Text>

                    <View style={styles.mapCard}>
                        {/* ── 3D Vücut Haritası Başlangıcı ──────────────── */}
                        <View style={[styles.canvasContainer, { height: 400, width: "100%" }]}>
                            <HumanBodyModelWrapper onSelectRegion={handleOrganSelect} />
                        </View>

                        {/* Seçilen organ etiketi */}
                        {organ && (
                            <View style={styles.selectedOrganBadge}>
                                <Text style={styles.selectedOrganEmoji}>{organ.emoji}</Text>
                                <Text style={styles.selectedOrganLabel}>{organ.label} seçildi</Text>
                            </View>
                        )}
                    </View>

                    {/* Yatay Kaydırılabilir Hızlı Seçim Butonları (Emoji ile) */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.organList} contentContainerStyle={{ paddingRight: 20 }}>
                        {ORGANS.map((org, index) => (
                            <TouchableOpacity
                                key={`organ-chip-${org.id}-${index}`}
                                style={[styles.organChip, selectedOrganId === org.id && styles.organChipActive]}
                                onPress={() => handleOrganSelect(org.id)}
                            >
                                <Text style={styles.organChipEmoji}>{org.emoji || "📍"}</Text>
                                <Text style={[styles.organChipText, selectedOrganId === org.id && styles.organChipTextActive]}>
                                    {org.label.split('/')[0]}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* ── Semptom Seçimi ────────────────────────────── */}
                {organ && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>
                            {organ.emoji} {organ.label} Semptomları
                        </Text>
                        <View style={styles.sympGrid}>
                            {organ.symptoms.map((s) => (
                                <TouchableOpacity
                                    key={s}
                                    style={[styles.sympChip, selectedSymptoms.includes(s) && styles.sympChipSel]}
                                    onPress={() => toggleSymptom(s)}
                                >
                                    <Text style={[styles.sympText, selectedSymptoms.includes(s) && { color: COLORS.teal, fontWeight: "700" }]}>
                                        {s}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* ── Serbest Şikayet & Sesli Komut Girişi ───────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Şikayetinizi Yazın veya Söyleyin (Yapay Zeka)</Text>

                    <View style={styles.voiceInputContainer}>
                        <TextInput
                            style={[styles.textArea, isListening && styles.textAreaListening]}
                            placeholder="Örn: 3 günden beri karın ağrısı..."
                            placeholderTextColor="#4A637A"
                            value={textComplaint}
                            onChangeText={setTextComplaint}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            editable={!isListening}
                        />

                        <TouchableOpacity
                            style={[styles.voiceBtn, isListening && styles.voiceBtnActive]}
                            onPress={simulateVoiceCommand}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.voiceBtnEmoji}>{isListening ? "⏳" : "🎙️"}</Text>
                            {isListening && <Text style={styles.voicePulseText}>Dinleniyor...</Text>}
                        </TouchableOpacity>
                    </View>

                    {!selectedOrganId && textComplaint.length > 5 && !isListening && (
                        <TouchableOpacity style={styles.aiAnalyzeBtn} onPress={() => analyzeTextAndSelectOrgan(textComplaint)}>
                            <Text style={styles.aiAnalyzeBtnText}>✨ Metni Analiz Et & Bölgeyi Bul</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* ── Arama Butonu ─────────────────────────────── */}
                <View style={styles.section}>
                    <TouchableOpacity
                        style={[styles.searchBtn, saving && { opacity: 0.7 }]}
                        onPress={handleSearch}
                        disabled={saving}
                    >
                        <Text style={styles.searchBtnText}>🔍 Uzman Bölüm Öner</Text>
                    </TouchableOpacity>
                </View>

                {/* ── Sonuçlar ─────────────────────────────────── */}
                {showResults && organ && (
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>💡 Önerilen Uzmanlar</Text>

                        {organ.specialists.map((sp, idx) => (
                            <SpecialistCard key={sp} spec={sp} rank={idx} />
                        ))}

                        {/* MHRS Yönlendirme Butonu */}
                        <TouchableOpacity style={styles.mhrsBtn} onPress={openMHRS}>
                            <Text style={styles.mhrsBtnIcon}>🏥</Text>
                            <View>
                                <Text style={styles.mhrsBtnTitle}>Sistemden Randevu Al</Text>
                                <Text style={styles.mhrsBtnSub}>
                                    {organ.mhrsCode} alanındaki uzmanlarımızı görün
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                )}

                <View style={{ height: 30 }} />
            </ScrollView>

            {/* HEAD MODAL */}
            <Modal visible={showHeadModal} transparent={true} animationType="slide">
                <View style={styles.headModalOverlay}>
                    <View style={styles.headModalContent}>
                        <View style={styles.headModalHeader}>
                            <Text style={styles.headModalTitle}>Baş / Yüz Bölgesi</Text>
                            <TouchableOpacity onPress={() => setShowHeadModal(false)}>
                                <Text style={styles.closeModalBtn}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.headModalSub}>Lütfen ilgilendiğiniz alt bölgeyi seçin:</Text>

                        <View style={styles.headGrid}>
                            {HEAD_SUB_REGIONS.map(id => {
                                const organ = ORGANS.find(o => o.id === id);
                                if (!organ) return null;
                                return (
                                    <TouchableOpacity
                                        key={id}
                                        style={[styles.headGridItem, { borderColor: organ.color || COLORS.border }]}
                                        onPress={() => handleHeadSubSelect(id)}
                                    >
                                        <Text style={styles.headGridIcon}>{organ.emoji}</Text>
                                        <Text style={styles.headGridLabel}>{organ.label}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: COLORS.bg },

    header: { padding: 20, paddingBottom: 10 },
    headerTitle: { fontSize: 24, fontWeight: "800", color: COLORS.text },
    headerSub: { fontSize: 13, color: COLORS.muted, marginTop: 6, lineHeight: 20 },

    mapSection: { paddingHorizontal: 16, marginBottom: 8 },
    sectionLabel: { fontSize: 14, fontWeight: "700", color: COLORS.sub, marginBottom: 12 },

    mapCard: {
        backgroundColor: COLORS.card,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        alignItems: "center",
        overflow: "hidden",
    },

    layerSwitcher: {
        flexDirection: "row",
        backgroundColor: "rgba(0,0,0,0.3)",
        borderRadius: 20,
        padding: 4,
        marginBottom: 12,
        width: "100%",
    },
    layerBtn: {
        flex: 1,
        paddingVertical: 8,
        alignItems: "center",
        borderRadius: 16,
    },
    layerBtnActive: { backgroundColor: COLORS.teal },
    layerBtnText: { color: COLORS.muted, fontSize: 13, fontWeight: "600" },
    layerBtnTextActive: { color: COLORS.bg, fontWeight: "800" },

    selectedOrganBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 12,
        backgroundColor: COLORS.tealFade,
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderWidth: 1,
        borderColor: COLORS.teal,
    },
    selectedOrganEmoji: { fontSize: 18 },
    selectedOrganLabel: { fontSize: 14, fontWeight: "700", color: COLORS.teal },

    quickOrgans: { marginTop: 12, marginBottom: 4 },
    organPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 8,
    },
    organPillEmoji: { fontSize: 14 },
    organPillText: { fontSize: 12, color: COLORS.muted, fontWeight: "600" },

    section: { paddingHorizontal: 16, marginBottom: 20 },

    sympGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    sympChip: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    sympChipSel: { backgroundColor: COLORS.tealFade, borderColor: COLORS.teal },
    sympText: { fontSize: 13, color: COLORS.muted, fontWeight: "500" },

    voiceInputContainer: {
        flexDirection: "row",
        alignItems: "stretch",
        gap: 12,
    },
    textArea: {
        flex: 1,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        color: COLORS.text,
        fontSize: 14,
        minHeight: 100,
    },
    textAreaListening: { borderColor: COLORS.teal, backgroundColor: COLORS.tealFade },

    voiceBtn: {
        width: 80,
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
    },
    voiceBtnActive: {
        backgroundColor: COLORS.orange,
        borderColor: COLORS.orange,
        shadowColor: COLORS.orange,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 15,
        elevation: 8,
    },
    voiceBtnEmoji: { fontSize: 32 },
    voicePulseText: { fontSize: 10, color: "#FFF", fontWeight: "700", marginTop: 4 },

    aiAnalyzeBtn: {
        backgroundColor: COLORS.purple,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: "center",
        marginTop: 12,
    },
    aiAnalyzeBtnText: { color: "#FFF", fontSize: 14, fontWeight: "700" },

    searchBtn: {
        backgroundColor: COLORS.teal,
        borderRadius: 16,
        paddingVertical: 17,
        alignItems: "center",
        shadowColor: COLORS.teal,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        elevation: 6,
    },
    searchBtnText: { color: COLORS.bg, fontSize: 16, fontWeight: "800" },

    specCard: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 16,
        padding: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginBottom: 10,
    },
    specCardTop: {
        borderColor: COLORS.teal,
        backgroundColor: COLORS.tealFade,
    },
    specRank: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: "center",
        alignItems: "center",
    },
    specRankText: { fontSize: 15, fontWeight: "800" },
    specName: { flex: 1, fontSize: 15, fontWeight: "700", color: COLORS.text },
    specBadge: { fontSize: 12, color: COLORS.teal, fontWeight: "700" },

    mhrsBtn: {
        backgroundColor: "#1A2F50",
        borderWidth: 2,
        borderColor: COLORS.orange,
        borderRadius: 18,
        padding: 18,
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        marginTop: 8,
    },
    mhrsBtnIcon: { fontSize: 32 },
    mhrsBtnTitle: { fontSize: 16, fontWeight: "800", color: COLORS.orange },
    mhrsBtnSub: { fontSize: 12, color: COLORS.muted, marginTop: 3 },

    // Head Modal Styles
    headModalOverlay: {
        flex: 1,
        backgroundColor: "rgba(10, 22, 40, 0.8)",
        justifyContent: "flex-end",
    },
    headModalContent: {
        backgroundColor: COLORS.card,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 30,
        paddingBottom: 50,
        borderTopWidth: 1,
        borderTopColor: COLORS.tealFade,
    },
    headModalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    headModalTitle: {
        color: COLORS.text,
        fontSize: 22,
        fontWeight: "bold",
    },
    closeModalBtn: {
        color: COLORS.muted,
        fontSize: 28,
        fontWeight: "300",
    },
    headModalSub: {
        color: COLORS.sub,
        fontSize: 14,
        marginBottom: 25,
    },
    headGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
    },
    headGridItem: {
        width: "48%",
        backgroundColor: "rgba(255,255,255,0.02)",
        borderRadius: 16,
        padding: 20,
        alignItems: "center",
        marginBottom: 15,
        borderWidth: 1,
    },
    headGridIcon: {
        fontSize: 36,
        marginBottom: 12,
    },
    headGridLabel: {
        color: COLORS.text,
        fontWeight: "bold",
        fontSize: 14,
        textAlign: "center"
    }
});

export default DoctorSearchScreen;

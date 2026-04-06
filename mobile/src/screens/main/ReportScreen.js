/**
 * Nizam-i Sifa — Yan Etki Raporlama Ekranı (Report Screen)
 * ===========================================================
 * SIDER veri seti uyumlu yan etki raporlama.
 * Raporu Firebase'e + FastAPI backend'e gönderir.
 * AI (Gemini) destekli analiz sonucu gösterir.
 */

import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    ScrollView,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
    Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { addDoc, collection, serverTimestamp, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import apiClient from "../../services/api";

const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    cardBorder: "#1E3A5F",
    teal: "#4ECDC4",
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    textSub: "#A0C0DC",
    orange: "#FF6B35",
    red: "#EF4444",
    green: "#22C55E",
};

// ─── Yaygın Yan Etki Listesi ─────────────────────────────────────
const COMMON_SIDE_EFFECTS = [
    "Baş ağrısı", "Bulantı", "Kusma", "Mide ağrısı", "İshal",
    "Kabızlık", "Baş dönmesi", "Yorgunluk", "Uyku hali",
    "Iştah kaybı", "Kaşıntı", "Deri döküntüsü", "Çarpıntı",
    "Nefes darlığı", "Kas ağrısı", "Eklem ağrısı", "Ödem",
    "Görme bulanıklığı", "Kulak çınlaması", "Ağız kuruluğu",
];

// ─── Şiddet Seçici ───────────────────────────────────────────────
const SeverityPicker = ({ value, onChange }) => {
    const levels = [
        { key: "mild", label: "Hafif", color: "#22C55E" },
        { key: "moderate", label: "Orta", color: "#F59E0B" },
        { key: "severe", label: "Şiddetli", color: "#EF4444" },
    ];
    return (
        <View style={styles.severityRow}>
            {levels.map((lv) => (
                <TouchableOpacity
                    key={lv.key}
                    style={[
                        styles.severityBtn,
                        { borderColor: lv.color },
                        value === lv.key && { backgroundColor: lv.color + "33" },
                    ]}
                    onPress={() => onChange(lv.key)}
                >
                    <Text style={[styles.severityText, { color: lv.color }]}>{lv.label}</Text>
                </TouchableOpacity>
            ))}
        </View>
    );
};

// ─── Ana Bileşen ─────────────────────────────────────────────────
const ReportScreen = ({ route }) => {
    const insets = useSafeAreaInsets();
    const { user, userProfile } = useAuth();

    const [medicationName, setMedicationName] = useState(route?.params?.initialMedication || "");
    const [selectedEffects, setSelectedEffects] = useState([]);
    const [severity, setSeverity] = useState("mild");
    const [painLevel, setPainLevel] = useState(3);
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const [selectedDoctorId, setSelectedDoctorId] = useState(null);
    const [aiResult, setAiResult] = useState(null);
    const [showResult, setShowResult] = useState(false);
    const [userMeds, setUserMeds] = useState([]);
    const [showMedPicker, setShowMedPicker] = useState(false);

    useEffect(() => {
        const fetchPrescriptions = async () => {
            if (user?.uid) {
                try {
                    const res = await apiClient.get(`patients/${user.uid}/prescriptions`);
                    const apiMeds = res.data.map(p => ({
                        name: p.medication_name,
                        dosage: p.dosage,
                        doctorId: p.doctor_id
                    }));
                    setUserMeds(apiMeds);
                } catch (err) {
                    console.warn("Reçete çekilemedi, eski liste kullanılıyor:", err);
                    if (userProfile?.medications) setUserMeds(userProfile.medications);
                }
            }
        };
        fetchPrescriptions();
    }, [user, userProfile]);

    const toggleEffect = (effect) => {
        setSelectedEffects((prev) =>
            prev.includes(effect) ? prev.filter((e) => e !== effect) : [...prev, effect]
        );
    };

    const handleSubmit = async () => {
        if (!medicationName.trim()) {
            Alert.alert("Eksik Bilgi", "Lütfen ilaç adını girin.");
            return;
        }
        if (selectedEffects.length === 0) {
            Alert.alert("Yan Etki Seç", "En az bir yan etki seçin.");
            return;
        }

        setLoading(true);
        try {
            const reportPayload = {
                patient_id: user.uid,
                doctor_id: selectedDoctorId,
                medication_name: medicationName.trim(),
                symptoms: selectedEffects.map((e) => ({ name: e, severity })),
                side_effects: selectedEffects,
                pain_level: painLevel,
                notes: notes.trim() || null,
            };

            // Firestore'a kaydet
            await addDoc(collection(db, "side_effect_reports"), {
                ...reportPayload,
                userId: user.uid,
                userEmail: user.email,
                createdAt: serverTimestamp(),
            });

            // Backend'e gönder (AI analizi için)
            let aiInsight = null;
            try {
                console.log("🚀 [ReportScreen] API'ye payload gönderiliyor:", reportPayload);
                const res = await apiClient.post("reports/process", reportPayload);
                console.log("✅ [ReportScreen] Backend Yanıtı:", res.data);
                aiInsight = res.data?.ai_insight;
            } catch (backendErr) {
                console.warn("❌ [ReportScreen] Backend bağlantısı yok, sadece Firebase'e kaydedildi.", backendErr);
            }

            setAiResult(aiInsight);
            setShowResult(true);
        } catch (err) {
            Alert.alert("Hata", "Rapor gönderilemedi. Lütfen tekrar deneyin.");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setMedicationName("");
        setSelectedDoctorId(null);
        setSelectedEffects([]);
        setSeverity("mild");
        setPainLevel(3);
        setNotes("");
        setAiResult(null);
        setShowResult(false);
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Başlık */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>💊 Yan Etki Raporu</Text>
                    <Text style={styles.headerSub}>
                        İlaç yan etkilerinizi bildirerek hem kendinize hem gelecekteki hastalara yardımcı olun
                    </Text>
                </View>

                {/* ── İlaç Seçimi ───────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>İlaç Adı</Text>
                    <View style={styles.inputRow}>
                        <TextInput
                            style={[styles.input, { flex: 1 }]}
                            placeholder="İlaç adını yazın..."
                            placeholderTextColor="#4A637A"
                            value={medicationName}
                            onChangeText={(text) => {
                                setMedicationName(text);
                                setSelectedDoctorId(null);
                            }}
                        />
                        {userMeds.length > 0 && (
                            <TouchableOpacity
                                style={styles.pickBtn}
                                onPress={() => setShowMedPicker(true)}
                            >
                                <Text style={styles.pickBtnText}>Listeden Seç</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* ── Ağrı Seviyesi ─────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Ağrı Seviyesi: <Text style={styles.painValue}>{painLevel}/10</Text></Text>
                    <View style={styles.painButtonRow}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <TouchableOpacity
                                key={n}
                                style={[
                                    styles.painBtn,
                                    { backgroundColor: painLevel >= n ? COLORS.teal : COLORS.card },
                                ]}
                                onPress={() => setPainLevel(n)}
                            >
                                <Text style={[styles.painBtnText, { color: painLevel >= n ? "#0A1628" : COLORS.textMuted }]}>
                                    {n}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* ── Yan Etkiler ───────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>
                        Yan Etkiler{" "}
                        <Text style={styles.selectedCount}>({selectedEffects.length} seçildi)</Text>
                    </Text>
                    <View style={styles.effectsGrid}>
                        {COMMON_SIDE_EFFECTS.map((effect) => {
                            const selected = selectedEffects.includes(effect);
                            return (
                                <TouchableOpacity
                                    key={effect}
                                    style={[styles.effectChip, selected && styles.effectChipSelected]}
                                    onPress={() => toggleEffect(effect)}
                                >
                                    <Text style={[styles.effectText, selected && styles.effectTextSelected]}>
                                        {effect}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* ── Şiddet ────────────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Genel Şiddet</Text>
                    <SeverityPicker value={severity} onChange={setSeverity} />
                </View>

                {/* ── Notlar ────────────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Ek Notlar (İsteğe Bağlı)</Text>
                    <TextInput
                        style={styles.textArea}
                        placeholder="Durumunuz hakkında ek bilgi paylaşın..."
                        placeholderTextColor="#4A637A"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </View>

                {/* ── Gönder Butonu ─────────────────────────────────── */}
                <View style={styles.section}>
                    <TouchableOpacity
                        style={[styles.submitBtn, loading && { opacity: 0.6 }]}
                        onPress={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? (
                            <View style={styles.loadingRow}>
                                <ActivityIndicator color="#0A1628" />
                                <Text style={styles.submitBtnText}>AI Analiz Yapıyor...</Text>
                            </View>
                        ) : (
                            <Text style={styles.submitBtnText}>🚀 Raporu Gönder & AI Analizi Al</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View style={{ height: 30 }} />
            </ScrollView>

            {/* ─── AI Sonuç Modal ─────────────────────────────────── */}
            <Modal visible={showResult} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.modalTitle}>🤖 AI Klinik Analiz</Text>
                            <View style={styles.modalDivider} />
                            {aiResult ? (
                                <View style={styles.aiResultContainer}>
                                    <Text style={styles.aiText}>{aiResult}</Text>
                                </View>
                            ) : (
                                <View style={styles.successBox}>
                                    <Text style={styles.successEmoji}>✅</Text>
                                    <Text style={styles.successTitle}>Rapor Kaydedildi!</Text>
                                    <Text style={styles.successDesc}>
                                        Yan etki raporunuz Firebase'e kaydedildi. AI analizi için backend bağlantısı gereklidir.
                                    </Text>
                                </View>
                            )}
                            <TouchableOpacity style={styles.closeBtn} onPress={resetForm}>
                                <Text style={styles.closeBtnText}>Tamam, Yeni Rapor</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* ─── İlaç Seçici Modal ──────────────────────────────── */}
            <Modal visible={showMedPicker} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalCard, { maxHeight: 350 }]}>
                        <Text style={styles.modalTitle}>İlaçlarınız</Text>
                        <ScrollView>
                            {userMeds.map((med, idx) => (
                                <TouchableOpacity
                                    key={idx}
                                    style={styles.medPickerItem}
                                    onPress={() => {
                                        setMedicationName(med.name);
                                        setSelectedDoctorId(med.doctorId || null);
                                        setShowMedPicker(false);
                                    }}
                                >
                                    <Text style={styles.medPickerName}>{med.name}</Text>
                                    <Text style={styles.medPickerDose}>{med.dosage}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity style={styles.closeBtn} onPress={() => setShowMedPicker(false)}>
                            <Text style={styles.closeBtnText}>İptal</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: COLORS.bg },
    header: { padding: 20, paddingBottom: 8 },
    headerTitle: { fontSize: 24, fontWeight: "800", color: COLORS.text },
    headerSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, lineHeight: 20 },

    section: { paddingHorizontal: 16, marginBottom: 20 },
    sectionLabel: { fontSize: 15, fontWeight: "700", color: COLORS.textSub, marginBottom: 10 },

    input: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 13,
        color: COLORS.text,
        fontSize: 15,
    },
    inputRow: { flexDirection: "row", gap: 8, alignItems: "center" },
    pickBtn: {
        backgroundColor: COLORS.teal + "22",
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 13,
        borderWidth: 1,
        borderColor: COLORS.teal,
    },
    pickBtnText: { color: COLORS.teal, fontSize: 12, fontWeight: "700" },

    // Pain
    painValue: { color: COLORS.teal, fontWeight: "800" },
    painButtonRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
    painBtn: {
        width: 34,
        height: 34,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    painBtnText: { fontSize: 13, fontWeight: "700" },

    // Effects
    selectedCount: { color: COLORS.teal, fontWeight: "600" },
    effectsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    effectChip: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    effectChipSelected: {
        backgroundColor: COLORS.teal + "22",
        borderColor: COLORS.teal,
    },
    effectText: { fontSize: 13, color: COLORS.textMuted, fontWeight: "500" },
    effectTextSelected: { color: COLORS.teal, fontWeight: "700" },

    // Severity
    severityRow: { flexDirection: "row", gap: 10 },
    severityBtn: {
        flex: 1,
        borderWidth: 2,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: "center",
    },
    severityText: { fontSize: 14, fontWeight: "700" },

    textArea: {
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        color: COLORS.text,
        fontSize: 14,
        minHeight: 100,
    },

    submitBtn: {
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
    submitBtnText: { color: "#0A1628", fontSize: 16, fontWeight: "800" },
    loadingRow: { flexDirection: "row", alignItems: "center", gap: 10 },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
    modalCard: {
        backgroundColor: "#0D2140",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: "85%",
    },
    modalTitle: { fontSize: 20, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
    modalDivider: { height: 1, backgroundColor: COLORS.cardBorder, marginBottom: 16 },
    aiResultContainer: { paddingVertical: 10, paddingHorizontal: 5 },
    aiText: { fontSize: 14, color: COLORS.textSub, lineHeight: 22 },
    closeBtn: {
        backgroundColor: COLORS.teal,
        borderRadius: 14,
        paddingVertical: 15,
        alignItems: "center",
        marginTop: 20,
    },
    closeBtnText: { color: "#0A1628", fontSize: 15, fontWeight: "800" },
    successBox: { alignItems: "center", gap: 10, paddingVertical: 20 },
    successEmoji: { fontSize: 56 },
    successTitle: { fontSize: 20, fontWeight: "800", color: COLORS.green },
    successDesc: { fontSize: 14, color: COLORS.textMuted, textAlign: "center", lineHeight: 22 },
    medPickerItem: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardBorder,
        flexDirection: "row",
        justifyContent: "space-between",
    },
    medPickerName: { fontSize: 15, color: COLORS.text, fontWeight: "600" },
    medPickerDose: { fontSize: 13, color: COLORS.textMuted },
});

export default ReportScreen;

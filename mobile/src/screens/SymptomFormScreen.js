/**
 * Nizam-i Sifa — Semptom Giriş Formu
 * =====================================
 * Ekran 1: Hasta ID, İlaç Adı, Ağrı Skalası, Semptom Seçici
 */

import React, { useState, useRef } from "react";
import {
    View,
    ScrollView,
    StyleSheet,
    Animated,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import {
    Text,
    TextInput,
    Button,
    Chip,
    Card,
    Divider,
    Portal,
    Snackbar,
    IconButton,
    Surface,
    ActivityIndicator,
} from "react-native-paper";
import Slider from "@react-native-community/slider";
import { Colors, Spacing, getPainColor } from "../config/theme";
import { SYMPTOMS, SEVERITY_LEVELS, COMMON_MEDICATIONS } from "../constants/data";
import api from "../services/api";
import { saveToOfflineQueue } from "../services/syncService";

export default function SymptomFormScreen({ navigation }) {
    // ─── State ────────────────────────────────────────────────────
    const [patientId, setPatientId] = useState("HASTA-001");
    const [medicationName, setMedicationName] = useState("");
    const [painLevel, setPainLevel] = useState(0);
    const [selectedSymptoms, setSelectedSymptoms] = useState([]);
    const [symptomSeverity, setSymptomSeverity] = useState({});
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const [snackVisible, setSnackVisible] = useState(false);
    const [snackMessage, setSnackMessage] = useState("");
    const [showMedSuggestions, setShowMedSuggestions] = useState(false);

    // ─── Animasyon ────────────────────────────────────────────────
    const pulseAnim = useRef(new Animated.Value(1)).current;

    const pulseAnimation = () => {
        Animated.sequence([
            Animated.timing(pulseAnim, {
                toValue: 1.05,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
                toValue: 1,
                duration: 150,
                useNativeDriver: true,
            }),
        ]).start();
    };

    // ─── Semptom Seçimi ───────────────────────────────────────────
    const toggleSymptom = (symptomId) => {
        pulseAnimation();
        setSelectedSymptoms((prev) => {
            if (prev.includes(symptomId)) {
                const newSeverity = { ...symptomSeverity };
                delete newSeverity[symptomId];
                setSymptomSeverity(newSeverity);
                return prev.filter((id) => id !== symptomId);
            }
            setSymptomSeverity((s) => ({ ...s, [symptomId]: "mild" }));
            return [...prev, symptomId];
        });
    };

    // ─── İlaç Önerileri Filtreleme ────────────────────────────────
    const filteredMeds = medicationName.length > 0
        ? COMMON_MEDICATIONS.filter((m) =>
            m.toLowerCase().includes(medicationName.toLowerCase())
        )
        : [];

    // ─── Form Gönderimi ──────────────────────────────────────────
    const handleSubmit = async () => {
        // Validasyon
        if (!patientId.trim()) {
            setSnackMessage("⚠️ Hasta ID giriniz.");
            setSnackVisible(true);
            return;
        }
        if (selectedSymptoms.length === 0) {
            setSnackMessage("⚠️ En az bir semptom seçiniz.");
            setSnackVisible(true);
            return;
        }

        setLoading(true);
        try {
            const reportData = {
                patient_id: patientId.trim(),
                medication_name: medicationName.trim(),
                symptoms: selectedSymptoms.map((id) => {
                    const symptom = SYMPTOMS.find((s) => s.id === id);
                    return {
                        name: symptom?.label || id,
                        severity: symptomSeverity[id] || "mild",
                    };
                }),
                pain_level: painLevel,
                side_effects: medicationName.trim()
                    ? [`İlaç: ${medicationName.trim()}`]
                    : [],
                notes: notes.trim() || null,
            };

            // API'ye gönderimi dene
            try {
                const response = await api.post("/api/v1/reports/process", reportData);
                const result = response.data;

                // Analiz ekranına yönlendir
                navigation.navigate("Analysis", {
                    report: result,
                    patientId: patientId.trim(),
                    medicationName: medicationName.trim(),
                    painLevel,
                });
            } catch (apiError) {
                console.warn("API Hatası, Çevrimdışı Belleğe Kaydediliyor:", apiError.message);

                // Hata alınırsa çevrimdışı kuyruğa kaydet
                await saveToOfflineQueue(reportData);

                setSnackMessage("⚠️ İnternet bağlantısı yok. Veriniz çevrimdışı kaydedildi.");
                setSnackVisible(true);

                // Formu temizle ve Anasayfaya dön
                setTimeout(() => {
                    navigation.navigate("Home");
                }, 2000);
            }
        } catch (error) {
            setSnackMessage(`❌ Beklenmeyen hata: ${error.message}`);
            setSnackVisible(true);
        } finally {
            setLoading(false);
        }
    };

    // ─── Ağrı Seviyesi Etiketi ────────────────────────────────────
    const getPainLabel = (level) => {
        if (level === 0) return "Ağrı Yok";
        if (level <= 3) return "Hafif Ağrı";
        if (level <= 6) return "Orta Ağrı";
        if (level <= 8) return "Şiddetli Ağrı";
        return "Dayanılmaz Ağrı";
    };

    // ─── RENDER ────────────────────────────────────────────────────
    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Başlık ──────────────────────────────────────────── */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>📋 Semptom Raporu</Text>
                    <Text style={styles.headerSubtitle}>
                        Günlük sağlık durumunuzu bildirin
                    </Text>
                </View>

                {/* ── Hasta ID ────────────────────────────────────────── */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>👤 Hasta Bilgileri</Text>
                        <TextInput
                            label="Hasta ID"
                            value={patientId}
                            onChangeText={setPatientId}
                            mode="outlined"
                            style={styles.input}
                            outlineColor={Colors.divider}
                            activeOutlineColor={Colors.primary}
                            textColor={Colors.textPrimary}
                            left={<TextInput.Icon icon="account-outline" color={Colors.textSecondary} />}
                        />
                    </Card.Content>
                </Card>

                {/* ── İlaç Adı ────────────────────────────────────────── */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>💊 Kullanılan İlaç</Text>
                        <TextInput
                            label="İlaç Adı (opsiyonel)"
                            value={medicationName}
                            onChangeText={(text) => {
                                setMedicationName(text);
                                setShowMedSuggestions(text.length > 0);
                            }}
                            mode="outlined"
                            style={styles.input}
                            outlineColor={Colors.divider}
                            activeOutlineColor={Colors.primary}
                            textColor={Colors.textPrimary}
                            left={<TextInput.Icon icon="pill" color={Colors.textSecondary} />}
                        />
                        {showMedSuggestions && filteredMeds.length > 0 && (
                            <View style={styles.suggestionsContainer}>
                                {filteredMeds.slice(0, 5).map((med) => (
                                    <Chip
                                        key={med}
                                        onPress={() => {
                                            setMedicationName(med);
                                            setShowMedSuggestions(false);
                                        }}
                                        style={styles.suggestionChip}
                                        textStyle={styles.suggestionText}
                                        compact
                                    >
                                        {med}
                                    </Chip>
                                ))}
                            </View>
                        )}
                    </Card.Content>
                </Card>

                {/* ── Ağrı Skalası ────────────────────────────────────── */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>🔥 Ağrı Seviyesi</Text>
                        <View style={styles.painHeader}>
                            <Animated.View
                                style={[
                                    styles.painBadge,
                                    {
                                        backgroundColor: getPainColor(painLevel),
                                        transform: [{ scale: pulseAnim }],
                                    },
                                ]}
                            >
                                <Text style={styles.painNumber}>{painLevel}</Text>
                            </Animated.View>
                            <Text
                                style={[
                                    styles.painLabel,
                                    { color: getPainColor(painLevel) },
                                ]}
                            >
                                {getPainLabel(painLevel)}
                            </Text>
                        </View>
                        <Slider
                            style={styles.slider}
                            minimumValue={0}
                            maximumValue={10}
                            step={1}
                            value={painLevel}
                            onValueChange={(val) => {
                                setPainLevel(val);
                                pulseAnimation();
                            }}
                            minimumTrackTintColor={getPainColor(painLevel)}
                            maximumTrackTintColor={Colors.divider}
                            thumbTintColor={getPainColor(painLevel)}
                        />
                        <View style={styles.sliderLabels}>
                            <Text style={styles.sliderLabel}>0</Text>
                            <Text style={styles.sliderLabel}>5</Text>
                            <Text style={styles.sliderLabel}>10</Text>
                        </View>
                    </Card.Content>
                </Card>

                {/* ── Semptom Seçimi ──────────────────────────────────── */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>
                            🩺 Semptomlar ({selectedSymptoms.length} seçili)
                        </Text>
                        <Text style={styles.sectionHint}>
                            Yaşadığınız semptomları seçin
                        </Text>
                        <View style={styles.chipGrid}>
                            {SYMPTOMS.map((symptom) => {
                                const isSelected = selectedSymptoms.includes(symptom.id);
                                return (
                                    <Chip
                                        key={symptom.id}
                                        selected={isSelected}
                                        onPress={() => toggleSymptom(symptom.id)}
                                        style={[
                                            styles.symptomChip,
                                            isSelected && styles.symptomChipSelected,
                                        ]}
                                        textStyle={[
                                            styles.chipText,
                                            isSelected && styles.chipTextSelected,
                                        ]}
                                        selectedColor={Colors.primary}
                                        showSelectedOverlay
                                        icon={isSelected ? "check-circle" : "circle-outline"}
                                    >
                                        {symptom.label}
                                    </Chip>
                                );
                            })}
                        </View>

                        {/* Seçili Semptomların Şiddet Seçimi */}
                        {selectedSymptoms.length > 0 && (
                            <View style={styles.severitySection}>
                                <Divider style={styles.divider} />
                                <Text style={styles.severityTitle}>
                                    Semptom Şiddeti
                                </Text>
                                {selectedSymptoms.map((id) => {
                                    const symptom = SYMPTOMS.find((s) => s.id === id);
                                    return (
                                        <View key={id} style={styles.severityRow}>
                                            <Text style={styles.severitySymptomName}>
                                                {symptom?.label}
                                            </Text>
                                            <View style={styles.severityChips}>
                                                {SEVERITY_LEVELS.map((level) => (
                                                    <Chip
                                                        key={level.value}
                                                        selected={symptomSeverity[id] === level.value}
                                                        onPress={() =>
                                                            setSymptomSeverity((prev) => ({
                                                                ...prev,
                                                                [id]: level.value,
                                                            }))
                                                        }
                                                        compact
                                                        style={[
                                                            styles.severityChip,
                                                            symptomSeverity[id] === level.value && {
                                                                backgroundColor: level.color + "30",
                                                                borderColor: level.color,
                                                            },
                                                        ]}
                                                        textStyle={[
                                                            styles.severityChipText,
                                                            symptomSeverity[id] === level.value && {
                                                                color: level.color,
                                                            },
                                                        ]}
                                                    >
                                                        {level.label}
                                                    </Chip>
                                                ))}
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        )}
                    </Card.Content>
                </Card>

                {/* ── Notlar ──────────────────────────────────────────── */}
                <Card style={styles.card}>
                    <Card.Content>
                        <Text style={styles.sectionTitle}>📝 Ek Notlar</Text>
                        <TextInput
                            label="Hekiminize iletmek istediğiniz bilgiler (opsiyonel)"
                            value={notes}
                            onChangeText={setNotes}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={[styles.input, styles.notesInput]}
                            outlineColor={Colors.divider}
                            activeOutlineColor={Colors.primary}
                            textColor={Colors.textPrimary}
                        />
                    </Card.Content>
                </Card>

                {/* ── Gönder Butonu ───────────────────────────────────── */}
                <Button
                    mode="contained"
                    onPress={handleSubmit}
                    loading={loading}
                    disabled={loading}
                    style={styles.submitButton}
                    contentStyle={styles.submitContent}
                    labelStyle={styles.submitLabel}
                    icon="send"
                    buttonColor={Colors.primary}
                >
                    {loading ? "Analiz Ediliyor..." : "Raporu Gönder"}
                </Button>

                <Text style={styles.footerNote}>
                    Raporunuz AI tarafından analiz edilecek ve hekiminize iletilecektir.
                </Text>
            </ScrollView>

            {/* ── Snackbar ──────────────────────────────────────────── */}
            <Portal>
                <Snackbar
                    visible={snackVisible}
                    onDismiss={() => setSnackVisible(false)}
                    duration={3000}
                    style={styles.snackbar}
                >
                    {snackMessage}
                </Snackbar>
            </Portal>
        </KeyboardAvoidingView>
    );
}

// ─── Styles ────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        padding: Spacing.md,
        paddingBottom: Spacing.xxl,
    },

    // Başlık
    header: {
        marginBottom: Spacing.lg,
        paddingTop: Spacing.md,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: "800",
        color: Colors.textPrimary,
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 15,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
    },

    // Kart
    card: {
        marginBottom: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.divider,
        elevation: 0,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    sectionHint: {
        fontSize: 13,
        color: Colors.textSecondary,
        marginBottom: Spacing.md,
    },

    // Input
    input: {
        backgroundColor: Colors.surfaceVariant,
        marginTop: Spacing.xs,
    },
    notesInput: {
        minHeight: 80,
    },

    // İlaç Önerileri
    suggestionsContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.xs,
        marginTop: Spacing.sm,
    },
    suggestionChip: {
        backgroundColor: Colors.surfaceVariant,
        borderColor: Colors.primary + "40",
        borderWidth: 1,
    },
    suggestionText: {
        fontSize: 12,
        color: Colors.primaryLight,
    },

    // Ağrı Skalası
    painHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: Spacing.md,
        gap: Spacing.md,
    },
    painBadge: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: "center",
        alignItems: "center",
    },
    painNumber: {
        fontSize: 24,
        fontWeight: "900",
        color: "#FFFFFF",
    },
    painLabel: {
        fontSize: 18,
        fontWeight: "700",
    },
    slider: {
        width: "100%",
        height: 40,
    },
    sliderLabels: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: Spacing.xs,
    },
    sliderLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
    },

    // Semptom Chip'leri
    chipGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.sm,
    },
    symptomChip: {
        backgroundColor: Colors.surfaceVariant,
        borderColor: Colors.divider,
        borderWidth: 1,
    },
    symptomChipSelected: {
        backgroundColor: Colors.primary + "20",
        borderColor: Colors.primary,
    },
    chipText: {
        color: Colors.textSecondary,
        fontSize: 13,
    },
    chipTextSelected: {
        color: Colors.primary,
        fontWeight: "600",
    },

    // Şiddet Seçimi
    severitySection: {
        marginTop: Spacing.md,
    },
    divider: {
        backgroundColor: Colors.divider,
        marginBottom: Spacing.md,
    },
    severityTitle: {
        fontSize: 15,
        fontWeight: "600",
        color: Colors.textSecondary,
        marginBottom: Spacing.md,
    },
    severityRow: {
        marginBottom: Spacing.md,
    },
    severitySymptomName: {
        fontSize: 14,
        fontWeight: "600",
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    severityChips: {
        flexDirection: "row",
        gap: Spacing.xs,
    },
    severityChip: {
        backgroundColor: Colors.surfaceVariant,
        borderWidth: 1,
        borderColor: Colors.divider,
    },
    severityChipText: {
        fontSize: 11,
        color: Colors.textSecondary,
    },

    // Gönder Butonu
    submitButton: {
        marginTop: Spacing.md,
        borderRadius: 16,
        elevation: 4,
    },
    submitContent: {
        height: 56,
    },
    submitLabel: {
        fontSize: 17,
        fontWeight: "700",
        letterSpacing: 0.5,
    },

    // Footer
    footerNote: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: "center",
        marginTop: Spacing.md,
        fontStyle: "italic",
    },

    // Snackbar
    snackbar: {
        backgroundColor: Colors.surface,
    },
});

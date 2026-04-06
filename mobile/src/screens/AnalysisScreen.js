/**
 * Nizam-i Sifa — Analiz Sonuç Ekranı
 * =====================================
 * Ekran 2: AI Klinik Değerlendirme kartı, kritik alarmlar ve özet.
 */

import React, { useEffect, useRef } from "react";
import {
    View,
    ScrollView,
    StyleSheet,
    Animated,
    Easing,
    Platform,
} from "react-native";
import {
    Text,
    Card,
    Button,
    Divider,
    Chip,
    Surface,
    IconButton,
} from "react-native-paper";
import { Colors, Spacing, getPainColor, getAlertColor } from "../config/theme";

export default function AnalysisScreen({ route, navigation }) {
    const { report, patientId, medicationName, painLevel } = route.params;

    // ─── Animasyonlar ─────────────────────────────────────────────
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Giriş animasyonu
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 600,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 600,
                easing: Easing.out(Easing.back(1.2)),
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 600,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();

        // Glow nabız efekti
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, {
                    toValue: 1,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(glowAnim, {
                    toValue: 0,
                    duration: 1500,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    // Alarm olup olmadığını kontrol et
    const hasCriticalAlerts =
        report.critical_alerts && report.critical_alerts.length > 0;

    // Alarm seviyesine göre ikon
    const getAlertIcon = (type) => {
        switch (type) {
            case "critical_pain":
            case "critical_symptom":
                return "alert-octagon";
            case "high_pain":
                return "alert";
            default:
                return "information";
        }
    };

    // ─── RENDER ────────────────────────────────────────────────────
    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
        >
            <Animated.View
                style={{
                    opacity: fadeAnim,
                    transform: [
                        { translateY: slideAnim },
                        { scale: scaleAnim },
                    ],
                }}
            >
                {/* ── Başlık ──────────────────────────────────────────── */}
                <View style={styles.header}>
                    <View style={styles.statusBadge}>
                        <Text style={styles.statusIcon}>
                            {hasCriticalAlerts ? "🔴" : "✅"}
                        </Text>
                        <Text
                            style={[
                                styles.statusText,
                                {
                                    color: hasCriticalAlerts
                                        ? Colors.alertCritical
                                        : Colors.alertSuccess,
                                },
                            ]}
                        >
                            {hasCriticalAlerts
                                ? "Dikkat Gerektiren Durum"
                                : "Rapor Başarıyla İşlendi"}
                        </Text>
                    </View>
                    <Text style={styles.reportId}>
                        Rapor: {report.report_id?.slice(0, 8)}...
                    </Text>
                </View>

                {/* ── Hasta Özet Kartı ────────────────────────────────── */}
                <Card style={styles.summaryCard}>
                    <Card.Content>
                        <Text style={styles.cardTitle}>📊 Rapor Özeti</Text>
                        <View style={styles.summaryGrid}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Hasta ID</Text>
                                <Text style={styles.summaryValue}>{patientId}</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Ağrı Seviyesi</Text>
                                <View style={styles.painBadgeSmall}>
                                    <Text
                                        style={[
                                            styles.summaryValue,
                                            { color: getPainColor(painLevel) },
                                        ]}
                                    >
                                        {painLevel}/10
                                    </Text>
                                </View>
                            </View>
                            {medicationName ? (
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryLabel}>İlaç</Text>
                                    <Text style={styles.summaryValue}>{medicationName}</Text>
                                </View>
                            ) : null}
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Durum</Text>
                                <Chip
                                    style={[
                                        styles.statusChip,
                                        {
                                            backgroundColor: hasCriticalAlerts
                                                ? Colors.alertCritical + "20"
                                                : Colors.alertSuccess + "20",
                                        },
                                    ]}
                                    textStyle={{
                                        color: hasCriticalAlerts
                                            ? Colors.alertCritical
                                            : Colors.alertSuccess,
                                        fontSize: 12,
                                        fontWeight: "700",
                                    }}
                                    compact
                                >
                                    {report.status === "processed" ? "İşlendi" : report.status}
                                </Chip>
                            </View>
                        </View>
                    </Card.Content>
                </Card>

                {/* ── Kritik Alarmlar ─────────────────────────────────── */}
                {hasCriticalAlerts && (
                    <Animated.View
                        style={{
                            opacity: glowAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.85, 1],
                            }),
                        }}
                    >
                        <Card
                            style={[
                                styles.alertCard,
                                { borderColor: Colors.alertCritical },
                            ]}
                        >
                            <Card.Content>
                                <View style={styles.alertHeader}>
                                    <Text style={styles.alertTitle}>🚨 Kritik Alarmlar</Text>
                                    <Chip
                                        style={styles.alertCountChip}
                                        textStyle={styles.alertCountText}
                                        compact
                                    >
                                        {report.critical_alerts.length}
                                    </Chip>
                                </View>
                                {report.critical_alerts.map((alert, index) => (
                                    <View key={index} style={styles.alertItem}>
                                        <View
                                            style={[
                                                styles.alertDot,
                                                {
                                                    backgroundColor: getAlertColor(
                                                        alert.type || "critical"
                                                    ),
                                                },
                                            ]}
                                        />
                                        <View style={styles.alertContent}>
                                            <Text style={styles.alertMessage}>
                                                {alert.message || alert.detail || JSON.stringify(alert)}
                                            </Text>
                                            {alert.type && (
                                                <Text style={styles.alertType}>
                                                    Tip: {alert.type}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                ))}
                            </Card.Content>
                        </Card>
                    </Animated.View>
                )}

                {/* ── AI Klinik Değerlendirme ─────────────────────────── */}
                <Card style={styles.aiCard}>
                    <Card.Content>
                        <View style={styles.aiHeader}>
                            <View style={styles.aiTitleRow}>
                                <Text style={styles.aiIcon}>🤖</Text>
                                <View>
                                    <Text style={styles.aiTitle}>Klinik Değerlendirme</Text>
                                    <Text style={styles.aiSubtitle}>
                                        Vertex AI (Gemini 2.0 Flash) Analizi
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <Divider style={styles.aiDivider} />

                        <View style={styles.aiBody}>
                            {report.ai_insight ? (
                                <Text style={styles.aiInsightText}>{report.ai_insight}</Text>
                            ) : (
                                <View style={styles.aiNoData}>
                                    <Text style={styles.aiNoDataIcon}>🔬</Text>
                                    <Text style={styles.aiNoDataText}>
                                        AI analizi şu anda kullanılamıyor.{"\n"}
                                        Lütfen daha sonra tekrar deneyin.
                                    </Text>
                                </View>
                            )}
                        </View>

                        <Divider style={styles.aiDivider} />

                        <View style={styles.aiFooter}>
                            <Text style={styles.aiDisclaimer}>
                                ⚠️ Bu analiz yapay zekâ tarafından üretilmiştir ve tıbbi teşhis
                                niteliği taşımaz. Kesin değerlendirme için hekiminize danışınız.
                            </Text>
                        </View>
                    </Card.Content>
                </Card>

                {/* ── İşlem Zamanı ────────────────────────────────────── */}
                <View style={styles.timestamp}>
                    <Text style={styles.timestampText}>
                        📅 İşlenme:{" "}
                        {report.processed_at
                            ? new Date(report.processed_at).toLocaleString("tr-TR")
                            : new Date().toLocaleString("tr-TR")}
                    </Text>
                </View>

                {/* ── Aksiyon Butonları ────────────────────────────────── */}
                <View style={styles.actions}>
                    <Button
                        mode="contained"
                        onPress={() => navigation.navigate("SymptomForm")}
                        style={styles.newReportButton}
                        contentStyle={styles.buttonContent}
                        labelStyle={styles.buttonLabel}
                        icon="plus-circle"
                        buttonColor={Colors.primary}
                    >
                        Yeni Rapor
                    </Button>

                    <Button
                        mode="outlined"
                        onPress={() => navigation.navigate("SymptomForm")}
                        style={styles.backButton}
                        contentStyle={styles.buttonContent}
                        labelStyle={[styles.buttonLabel, { color: Colors.textSecondary }]}
                        icon="arrow-left"
                        textColor={Colors.textSecondary}
                    >
                        Geri Dön
                    </Button>
                </View>
            </Animated.View>
        </ScrollView>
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
        alignItems: "center",
        marginBottom: Spacing.lg,
        paddingTop: Spacing.md,
    },
    statusBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    statusIcon: {
        fontSize: 24,
    },
    statusText: {
        fontSize: 18,
        fontWeight: "800",
    },
    reportId: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontFamily: Platform?.OS === "ios" ? "Menlo" : "monospace",
    },

    // Özet Kartı
    summaryCard: {
        marginBottom: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.divider,
        elevation: 0,
    },
    cardTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    summaryGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.md,
    },
    summaryItem: {
        minWidth: "40%",
        flex: 1,
    },
    summaryLabel: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginBottom: 2,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: "700",
        color: Colors.textPrimary,
    },
    painBadgeSmall: {
        flexDirection: "row",
        alignItems: "center",
    },
    statusChip: {
        alignSelf: "flex-start",
        marginTop: 2,
    },

    // Alarm Kartı
    alertCard: {
        marginBottom: Spacing.md,
        backgroundColor: Colors.alertCritical + "10",
        borderRadius: 16,
        borderWidth: 2,
        elevation: 0,
    },
    alertHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: Spacing.md,
    },
    alertTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: Colors.alertCritical,
    },
    alertCountChip: {
        backgroundColor: Colors.alertCritical,
    },
    alertCountText: {
        color: "#FFFFFF",
        fontWeight: "800",
        fontSize: 13,
    },
    alertItem: {
        flexDirection: "row",
        alignItems: "flex-start",
        marginBottom: Spacing.sm,
        gap: Spacing.sm,
    },
    alertDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginTop: 5,
    },
    alertContent: {
        flex: 1,
    },
    alertMessage: {
        fontSize: 14,
        color: Colors.textPrimary,
        lineHeight: 20,
    },
    alertType: {
        fontSize: 11,
        color: Colors.textSecondary,
        marginTop: 2,
        fontStyle: "italic",
    },

    // AI Klinik Değerlendirme
    aiCard: {
        marginBottom: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.primary + "40",
        elevation: 0,
    },
    aiHeader: {
        marginBottom: Spacing.sm,
    },
    aiTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
    },
    aiIcon: {
        fontSize: 32,
    },
    aiTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: Colors.primary,
    },
    aiSubtitle: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 1,
    },
    aiDivider: {
        backgroundColor: Colors.primary + "30",
        marginVertical: Spacing.sm,
    },
    aiBody: {
        paddingVertical: Spacing.sm,
    },
    aiInsightText: {
        fontSize: 15,
        color: Colors.textPrimary,
        lineHeight: 24,
        letterSpacing: 0.2,
    },
    aiNoData: {
        alignItems: "center",
        padding: Spacing.lg,
    },
    aiNoDataIcon: {
        fontSize: 48,
        marginBottom: Spacing.sm,
    },
    aiNoDataText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: "center",
        lineHeight: 20,
    },
    aiFooter: {
        paddingTop: Spacing.xs,
    },
    aiDisclaimer: {
        fontSize: 11,
        color: Colors.alertWarning,
        lineHeight: 16,
        fontStyle: "italic",
    },

    // Timestamp
    timestamp: {
        alignItems: "center",
        marginBottom: Spacing.md,
    },
    timestampText: {
        fontSize: 12,
        color: Colors.textSecondary,
    },

    // Butonlar
    actions: {
        gap: Spacing.sm,
    },
    newReportButton: {
        borderRadius: 16,
        elevation: 4,
    },
    backButton: {
        borderRadius: 16,
        borderColor: Colors.divider,
    },
    buttonContent: {
        height: 52,
    },
    buttonLabel: {
        fontSize: 16,
        fontWeight: "700",
    },
});

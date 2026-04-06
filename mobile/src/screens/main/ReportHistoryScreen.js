import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineChart } from "react-native-chart-kit";
import { useAuth } from "../../context/AuthContext";
import { collection, query, where, orderBy, getDocs, limit } from "firebase/firestore";
import { db } from "../../config/firebase";
import api from "../../services/api";

const screenWidth = Dimensions.get("window").width;

const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    cardBorder: "#1E3A5F",
    teal: "#4ECDC4",
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    textSub: "#A0C0DC",
    orange: "#FF6B35",
};

export default function ReportHistoryScreen({ navigation }) {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    const [reports, setReports] = useState([]);
    const [trendSummary, setTrendSummary] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReports = async () => {
            if (!user?.uid) return;
            try {
                // Raporları çek
                const q = query(
                    collection(db, "side_effect_reports"),
                    where("patient_id", "==", user.uid)
                );
                const snapshot = await getDocs(q);
                let docs = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate()?.toISOString() || new Date().toISOString()
                }));

                docs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                const latestDocs = docs.slice(0, 10);
                setReports(latestDocs.reverse());

                // Trend Analizini çek (API'den)
                try {
                    const trendRes = await api.get(`patients/${user.uid}/trends?days=30`);
                    if (trendRes.data && trendRes.data.ai_summary) {
                        setTrendSummary(trendRes.data.ai_summary);
                    }
                } catch (err) {
                    console.error("Trend çekilemedi:", err.message, "URL:", err.config?.url, "BaseURL:", err.config?.baseURL);
                }

            } catch (error) {
                console.error("Geçmiş raporlar çekilemedi:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, [user]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.teal} />
                <Text style={styles.loadingText}>Geçmiş Raporlar Yükleniyor...</Text>
            </View>
        );
    }

    // Chart Data Preparation
    const chartLabels = reports.map(r => {
        const d = new Date(r.createdAt);
        return `${d.getDate()}/${d.getMonth() + 1}`;
    });

    const painData = reports.map(r => r.pain_level || 0);

    const chartData = {
        labels: chartLabels.length > 0 ? chartLabels : ["Veri Yok"],
        datasets: [
            {
                data: painData.length > 0 ? painData : [0],
                color: (opacity = 1) => `rgba(78, 205, 196, ${opacity})`,
                strokeWidth: 3
            }
        ],
        legend: ["Ağrı / Şikayet Seviyesi"]
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Rapor Geçmişi ve AI Analizi</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {trendSummary && (
                    <View style={styles.aiSummaryCard}>
                        <View style={styles.aiHeader}>
                            <Text style={styles.aiHeaderIcon}>🧠</Text>
                            <Text style={styles.aiHeaderTitle}>Genel İyileşme Analizi</Text>
                        </View>
                        <Text style={styles.aiSummaryText}>{trendSummary}</Text>
                        <View style={styles.aiBadge}>
                            <Text style={styles.aiBadgeText}>Gemini AI Tarafından Hazırlandı</Text>
                        </View>
                    </View>
                )}

                <View style={styles.chartCard}>
                    <Text style={styles.cardTitle}>İyileşme Grafiği (Ağrı Skalası)</Text>
                    {reports.length > 1 ? (
                        <LineChart
                            data={chartData}
                            width={screenWidth - 80}
                            height={220}
                            chartConfig={{
                                backgroundColor: COLORS.card,
                                backgroundGradientFrom: COLORS.card,
                                backgroundGradientTo: COLORS.card,
                                decimalPlaces: 0,
                                color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(90, 126, 160, ${opacity})`,
                                style: { borderRadius: 16 },
                                propsForDots: { r: "5", strokeWidth: "2", stroke: COLORS.teal }
                            }}
                            bezier
                            style={{ marginVertical: 8, borderRadius: 16 }}
                        />
                    ) : (
                        <View style={styles.emptyChart}>
                            <Text style={styles.emptyText}>Grafik için en az 2 rapor gereklidir.</Text>
                        </View>
                    )}
                </View>

                <Text style={styles.sectionTitle}>Gemini AI Değerlendirmeleri</Text>

                {reports.slice().reverse().map((r, idx) => (
                    <View key={r.id || idx} style={styles.reportCard}>
                        <View style={styles.reportHeader}>
                            <Text style={styles.reportDate}>
                                {new Date(r.createdAt).toLocaleDateString("tr-TR")}
                            </Text>
                            <View style={styles.painBadge}>
                                <Text style={styles.painText}>Ağrı: {r.pain_level}/10</Text>
                            </View>
                        </View>
                        <Text style={styles.medName}>💊 {r.medication_name}</Text>
                        <Text style={styles.symptomsText}>
                            Semptomlar: {(r.side_effects || []).join(", ")}
                        </Text>

                        <View style={styles.aiBox}>
                            <Text style={styles.aiTitle}>🤖 AI Yorumu</Text>
                            <Text style={styles.aiDesc}>
                                {r.pain_level > 6
                                    ? "Ağrı seviyeniz yüksek. Belirtiler şiddetli görünmektedir. Lütfen doktorunuzla acilen görüşün."
                                    : "Raporlanan yan etkiler ilacın beklenen tolere edilebilir sınırları içerisindedir."}
                            </Text>
                        </View>
                    </View>
                ))}

                {reports.length === 0 && (
                    <View style={{ alignItems: "center", marginTop: 40 }}>
                        <Text style={styles.emptyText}>Henüz hiç yan etki raporlamadınız.</Text>
                    </View>
                )}

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg },
    loadingContainer: { flex: 1, backgroundColor: COLORS.bg, justifyContent: "center", alignItems: "center" },
    loadingText: { color: COLORS.teal, marginTop: 15, fontWeight: "600" },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 15 },
    backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
    backButtonText: { color: "white", fontSize: 18, fontWeight: "bold" },
    headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
    content: { padding: 20, paddingBottom: 100 },
    chartCard: { backgroundColor: COLORS.card, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 25, alignItems: "center" },
    cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: "bold", marginBottom: 15, alignSelf: "flex-start" },
    emptyChart: { height: 220, justifyContent: "center", alignItems: "center" },
    emptyText: { color: COLORS.textMuted, fontSize: 14 },
    sectionTitle: { color: COLORS.textSub, fontSize: 14, fontWeight: "bold", textTransform: "uppercase", marginBottom: 15 },
    reportCard: { backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", borderRadius: 15, padding: 18, marginBottom: 15 },
    reportHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
    reportDate: { color: COLORS.textSub, fontSize: 13, fontWeight: "bold" },
    painBadge: { backgroundColor: "rgba(255, 107, 53, 0.2)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    painText: { color: COLORS.orange, fontSize: 12, fontWeight: "bold" },
    medName: { color: COLORS.text, fontSize: 15, fontWeight: "bold", marginBottom: 5 },
    symptomsText: { color: COLORS.textMuted, fontSize: 13, marginBottom: 15 },
    aiBox: { backgroundColor: "rgba(78, 205, 196, 0.1)", borderLeftWidth: 3, borderLeftColor: COLORS.teal, padding: 12, borderRadius: 8 },
    aiTitle: { color: COLORS.teal, fontSize: 13, fontWeight: "bold", marginBottom: 5 },
    aiDesc: { color: COLORS.text, fontSize: 13, lineHeight: 20 },
    aiSummaryCard: { backgroundColor: "rgba(78, 205, 196, 0.08)", borderRadius: 20, padding: 20, marginBottom: 25, borderWidth: 1, borderColor: "rgba(78, 205, 196, 0.2)" },
    aiHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    aiHeaderIcon: { fontSize: 24, marginRight: 10 },
    aiHeaderTitle: { color: COLORS.teal, fontSize: 16, fontWeight: "bold" },
    aiSummaryText: { color: COLORS.text, fontSize: 14, lineHeight: 22, marginBottom: 15 },
    aiBadge: { alignSelf: "flex-end", backgroundColor: "rgba(78, 205, 196, 0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
    aiBadgeText: { color: COLORS.teal, fontSize: 10, fontWeight: "600", textTransform: "uppercase" },
});

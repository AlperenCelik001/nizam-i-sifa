/**
 * Nizam-i Sifa — Ana Sayfa (Home Screen)
 * =========================================
 * Instagram benzeri modern dashboard:
 * - Hoş geldin mesajı
 * - Aktif ilaç kartları (dozaj & kullanım)
 * - Geçmiş randevular özeti
 */

import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
    ActivityIndicator,
    Modal,
    Dimensions
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { collection, query, where, orderBy, limit, getDocs, doc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebase";
const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// ─── Renk Paleti ──────────────────────────────────────────────────
const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    cardBorder: "#1E3A5F",
    teal: "#4ECDC4",
    tealDark: "#2DA8A0",
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    textSub: "#A0C0DC",
    orange: "#FF6B35",
    purple: "#8B5CF6",
    pink: "#EC4899",
};

// ─── İlaç Kartı Bileşeni ──────────────────────────────────────────
const MedicationCard = ({ med, onPress }) => {
    const colorMap = [COLORS.teal, COLORS.orange, COLORS.purple, COLORS.pink];
    const color = colorMap[Math.abs(med.name?.charCodeAt(0) || 0) % colorMap.length];

    return (
        <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
            <View style={[styles.medCard, { borderTopColor: color }]}>
                <View style={[styles.medIconCircle, { backgroundColor: color + "22" }]}>
                    <Text style={styles.medIcon}>💊</Text>
                </View>
                <View style={styles.medInfo}>
                    <Text style={styles.medName}>{med.name || med.medication_name || "Bilinmeyen İlaç"}</Text>
                    <Text style={styles.medDosage}>{med.dosage || "Dozaj belirtilmemiş"}</Text>

                    {med.doctorName && (
                        <Text style={styles.medDoctor}>👨‍⚕️ {med.doctorName}</Text>
                    )}

                    {med.diagnosis && (
                        <Text style={styles.medDiagnosis}>🩺 Teşhis: {med.diagnosis}</Text>
                    )}

                    <View style={styles.medTagRow}>
                        <View style={[styles.medTag, { backgroundColor: color + "22" }]}>
                            <Text style={[styles.medTagText, { color }]}>{med.frequency || "Günlük"}</Text>
                        </View>
                    </View>
                </View>
                <View style={styles.medStatus}>
                    <View style={[styles.statusDot, { backgroundColor: "#22C55E" }]} />
                    <Text style={styles.statusText}>Aktif</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

// ─── Randevu Kartı ────────────────────────────────────────────────
const AppointmentCard = ({ appt, onPress }) => (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
        <View style={styles.apptCard}>
            <View style={styles.apptDateBox}>
                <Text style={styles.apptDay}>{appt.day || "—"}</Text>
                <Text style={styles.apptMonth}>{appt.month || "—"}</Text>
            </View>
            <View style={styles.apptInfo}>
                <Text style={styles.apptDoctor}>{appt.doctorName || "Hekim Adı"}</Text>
                <Text style={styles.apptSpec}>{appt.specialty || "Uzmanlık Alanı"}</Text>
                <Text style={styles.apptHospital}>{appt.hospital || "Hastane"}</Text>
            </View>
            <View style={styles.apptStatus}>
                <Text style={styles.apptStatusText}>
                    {appt.status === "completed" ? "✅ Tamamlandı" : "⏳ Bekliyor"}
                </Text>
            </View>
        </View>
    </TouchableOpacity>
);

// ─── Ana Bileşen ──────────────────────────────────────────────────
const HomeScreen = () => {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { user, userProfile } = useAuth();
    const [medications, setMedications] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [reportCount, setReportCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const firstName = userProfile?.firstName || user?.email?.split("@")[0] || "Kullanıcı";

    useEffect(() => {
        if (!user) return;

        // 1. İlaçlar İçin Real-time Dinleyici (onSnapshot)
        const userDocRef = doc(db, "users", user.uid);
        const unsubUser = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setMedications(data.medications || []);
            }
        }, (err) => console.error("User onSnapshot Error:", err));

        // 2. Randevular İçin Real-time Dinleyici
        const appQuery = query(
            collection(db, "appointments"),
            where("patient_id", "==", user.uid)
        );
        const unsubAppts = onSnapshot(appQuery, (querySnapshot) => {
            const appsData = querySnapshot.docs.map(d => ({
                id: d.id,
                ...d.data()
            }));

            // UI Formatına Çevir
            const formattedApps = appsData.map(a => {
                const dLocal = new Date(a.date || a.created_at);
                return {
                    id: a.id || a.appointment_id,
                    day: dLocal.getDate().toString(),
                    month: dLocal.toLocaleDateString("tr-TR", { month: "short" }),
                    doctorName: a.doctor_name || "Doktorunuz",
                    specialty: a.specialty || "Uzmanlık",
                    hospital: a.hospital || "Merkez Hastanesi",
                    status: a.status === 'pending' ? 'upcoming' : 'completed',
                    doctor_name: a.doctor_name, // Backend field
                    date: a.date,               // Backend field
                    notes: a.notes,             // Backend field
                    originalDate: a.date
                };
            });

            // Tarihe göre sırala (en yakın olan en üstte)
            formattedApps.sort((a, b) => new Date(a.originalDate) - new Date(b.originalDate));
            setAppointments(formattedApps);
            setLoading(false);
        }, (err) => {
            console.error("Appts onSnapshot Error:", err);
            setLoading(false);
        });

        // 3. Raporlar İçin Real-time Dinleyici (Sadece Sayı)
        const reportsQuery = query(
            collection(db, "side_effect_reports"),
            where("patient_id", "==", user.uid)
        );
        const unsubReports = onSnapshot(reportsQuery, (querySnapshot) => {
            setReportCount(querySnapshot.size);
        }, (err) => console.error("Reports onSnapshot Error:", err));

        return () => {
            unsubUser();
            unsubAppts();
            unsubReports();
        };
    }, [user]);

    const onRefresh = async () => {
        setRefreshing(true);
        // onSnapshot zaten güncel tutuyor ama manuel tetikleme istense bile burası boş kalabilir veya ek veri çekebilir.
        setTimeout(() => setRefreshing(false), 1000);
    };

    // Demo veriler (Firebase henüz boşsa)
    const demoMeds = medications.length > 0 ? medications : [
        { name: "Metformin", dosage: "500mg", frequency: "Günde 2x", route: "Oral", doctorName: "Dr. Sistem" },
        { name: "Lisinopril", dosage: "10mg", frequency: "Günde 1x", route: "Oral", doctorName: "Dr. Sistem" },
    ];
    const demoAppts = appointments.length > 0 ? appointments : [
        { day: "15", month: "Şub", doctorName: "Dr. Ahmet Yılmaz", specialty: "Dahiliye", hospital: "Ankara Şehir Hastanesi", status: "completed" }
    ];

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Günaydın";
        if (hour < 18) return "İyi öğleden sonra";
        return "İyi akşamlar";
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.teal} />
            </View>
        );
    }

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.teal} />}
            >
                {/* ── Üst Bar ─────────────────────────────────────── */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>{getGreeting()},</Text>
                        <Text style={styles.userName}>{firstName} 👋</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.profileBtn}
                        onPress={() => navigation.navigate("Profile")}
                    >
                        <View style={styles.avatarCircle}>
                            <Text style={styles.avatarText}>
                                {firstName.charAt(0).toUpperCase()}
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* ── Durum Özet Kartları ──────────────────────────── */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsRow}>
                    <TouchableOpacity activeOpacity={0.8} style={[styles.statCard, { borderLeftColor: COLORS.teal }]} onPress={() => navigation.navigate("MedicationList")}>
                        <Text style={styles.statValue}>{medications.length}</Text>
                        <Text style={styles.statLabel}>Aktif İlaç</Text>
                    </TouchableOpacity>
                    <TouchableOpacity activeOpacity={0.8} style={[styles.statCard, { borderLeftColor: COLORS.orange }]} onPress={() => navigation.navigate("AppointmentHistory")}>
                        <Text style={styles.statValue}>{appointments.length}</Text>
                        <Text style={styles.statLabel}>Randevu</Text>
                    </TouchableOpacity>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => navigation.navigate("ReportHistory")}>
                        <View style={[styles.statCard, { borderLeftColor: COLORS.purple }]}>
                            <Text style={styles.statValue}>{reportCount}</Text>
                            <Text style={styles.statLabel}>Rapor</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => navigation.navigate("ReportHistory")}>
                        <View style={[styles.statCard, { borderLeftColor: "#22C55E" }]}>
                            <Text style={[styles.statValue, { color: "#22C55E" }]}>İyi</Text>
                            <Text style={styles.statLabel}>Durum</Text>
                        </View>
                    </TouchableOpacity>
                </ScrollView>

                {/* ── İlaçlarım ────────────────────────────────────── */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>💊 İlaçlarım</Text>
                        <TouchableOpacity onPress={() => navigation.navigate("MedicationList")}>
                            <Text style={styles.seeAll}>Tümünü Gör</Text>
                        </TouchableOpacity>
                    </View>
                    {medications.map((med, idx) => (
                        <MedicationCard
                            key={idx}
                            med={med}
                            onPress={() => navigation.navigate("MedicationDetails", { medication: med })}
                        />
                    ))}
                    {medications.length === 0 && (
                        <Text style={{ color: COLORS.textMuted, fontSize: 13, textAlign: "center", marginTop: 10 }}>Henüz aktif ilacınız bulunmuyor.</Text>
                    )}
                </View>

                {/* ── Randevu Geçmişi ──────────────────────────────── */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>🗓️ Randevularım</Text>
                        <TouchableOpacity onPress={() => navigation.navigate("AppointmentBooking")} style={{ backgroundColor: "rgba(78,205,196,0.2)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}>
                            <Text style={styles.seeAll}>+ Yeni Randevu</Text>
                        </TouchableOpacity>
                    </View>
                    {appointments.map((appt, idx) => (
                        <AppointmentCard
                            key={idx}
                            appt={appt}
                            onPress={() => navigation.navigate("AppointmentDetails", { appointment: appt })}
                        />
                    ))}
                    {appointments.length === 0 && (
                        <Text style={{ color: COLORS.textMuted, fontSize: 13, textAlign: "center", marginTop: 10 }}>Yakın zamanda randevunuz bulunmuyor.</Text>
                    )}
                </View>

                {/* ── Hızlı Eylemler ───────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>⚡ Hızlı Eylemler</Text>
                    <View style={styles.quickActions}>
                        <TouchableOpacity
                            style={[styles.quickBtn, { backgroundColor: COLORS.teal + "22", borderColor: COLORS.teal }]}
                            onPress={() => navigation.navigate("Report")}
                        >
                            <Text style={styles.quickBtnIcon}>📝</Text>
                            <Text style={[styles.quickBtnText, { color: COLORS.teal }]}>Yan Etki{"\n"}Raporla</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.quickBtn, { backgroundColor: COLORS.orange + "22", borderColor: COLORS.orange }]}
                            onPress={() => navigation.navigate("DoctorSearch")}
                        >
                            <Text style={styles.quickBtnIcon}>🩺</Text>
                            <Text style={[styles.quickBtnText, { color: COLORS.orange }]}>Hekim{"\n"}Bul</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.quickBtn, { backgroundColor: COLORS.purple + "22", borderColor: COLORS.purple }]}
                            onPress={() => navigation.navigate("ReportHistory")}
                        >
                            <Text style={styles.quickBtnIcon}>📊</Text>
                            <Text style={[styles.quickBtnText, { color: COLORS.purple }]}>İlerleme{"\n"}Grafikleri</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 20 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: COLORS.bg },
    loadingContainer: { flex: 1, backgroundColor: COLORS.bg, justifyContent: "center", alignItems: "center" },

    // Header
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
    },
    greeting: { fontSize: 14, color: COLORS.textMuted, fontWeight: "500" },
    userName: { fontSize: 24, fontWeight: "800", color: COLORS.text, marginTop: 2 },
    profileBtn: { padding: 2 },
    avatarCircle: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: COLORS.teal,
        justifyContent: "center",
        alignItems: "center",
        shadowColor: COLORS.teal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 4,
    },
    avatarText: { fontSize: 18, fontWeight: "800", color: "#0A1628" },

    // Stats
    statsRow: { paddingHorizontal: 16, paddingVertical: 12 },
    statCard: {
        backgroundColor: COLORS.card,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 18,
        marginRight: 10,
        borderLeftWidth: 3,
        minWidth: 90,
        alignItems: "center",
    },
    statValue: { fontSize: 22, fontWeight: "800", color: COLORS.text },
    statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2, textAlign: "center" },

    // Sections
    section: { paddingHorizontal: 16, marginBottom: 6 },
    sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, marginTop: 16 },
    sectionTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
    seeAll: { fontSize: 13, color: COLORS.teal, fontWeight: "600" },

    // Med Card
    medCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        flexDirection: "row",
        alignItems: "center",
        borderTopWidth: 3,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    medIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    medIcon: { fontSize: 22 },
    medInfo: { flex: 1 },
    medName: { fontSize: 15, fontWeight: "700", color: COLORS.text },
    medDosage: { fontSize: 13, color: COLORS.textSub, marginTop: 2 },
    medDoctor: { fontSize: 12, color: COLORS.teal, marginTop: 4, fontWeight: "600" },
    medDiagnosis: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, fontStyle: "italic" },
    medTagRow: { flexDirection: "row", gap: 6, marginTop: 8 },
    medTag: {
        backgroundColor: COLORS.cardBorder,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    medTagText: { fontSize: 10, color: COLORS.textMuted, fontWeight: "600" },
    medStatus: { alignItems: "center", gap: 4 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontSize: 10, color: "#22C55E", fontWeight: "600" },

    // Appointment Card
    apptCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        gap: 12,
    },
    apptDateBox: {
        backgroundColor: COLORS.teal + "22",
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        alignItems: "center",
        minWidth: 52,
    },
    apptDay: { fontSize: 22, fontWeight: "800", color: COLORS.teal },
    apptMonth: { fontSize: 11, color: COLORS.teal, fontWeight: "600", marginTop: 2 },
    apptInfo: { flex: 1 },
    apptDoctor: { fontSize: 15, fontWeight: "700", color: COLORS.text },
    apptSpec: { fontSize: 12, color: COLORS.teal, marginTop: 2 },
    apptHospital: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
    apptStatus: {},
    apptStatusText: { fontSize: 11, color: COLORS.textMuted },

    // Quick Actions
    quickActions: { flexDirection: "row", gap: 10, marginTop: 12 },
    quickBtn: {
        flex: 1,
        borderRadius: 16,
        borderWidth: 1,
        paddingVertical: 14,
        alignItems: "center",
        gap: 6,
    },
    quickBtnText: { fontSize: 11, fontWeight: "700", textAlign: "center" },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "flex-end",
    },
    modalContent: {
        backgroundColor: COLORS.bg,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        minHeight: SCREEN_HEIGHT * 0.5,
        maxHeight: SCREEN_HEIGHT * 0.8,
        paddingBottom: 40,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    modalHeader: {
        padding: 20,
        alignItems: "center",
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardBorder,
    },
    modalHandle: {
        width: 40,
        height: 5,
        backgroundColor: COLORS.cardBorder,
        borderRadius: 3,
        marginBottom: 15,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: COLORS.text,
    },
    closeBtn: {
        position: "absolute",
        right: -100, // alignment with title flex
        top: -20,
        color: COLORS.orange,
        fontWeight: "700",
    },
    modalInner: {
        padding: 24,
    },
    modalMedHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 20,
        marginBottom: 30,
    },
    modalIconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: COLORS.teal + "22",
        justifyContent: "center",
        alignItems: "center",
    },
    modalMedName: {
        fontSize: 24,
        fontWeight: "800",
        color: COLORS.teal,
    },
    modalMedDosage: {
        fontSize: 16,
        color: COLORS.textMuted,
        marginTop: 4,
    },
    infoRow: {
        flexDirection: "row",
        gap: 15,
        marginBottom: 20,
    },
    infoItem: {
        flex: 1,
        backgroundColor: COLORS.card,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    infoLabel: {
        fontSize: 12,
        color: COLORS.textMuted,
        marginBottom: 4,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
    },
    detailBox: {
        backgroundColor: COLORS.card,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        marginBottom: 15,
    },
    detailLabel: {
        fontSize: 12,
        color: COLORS.textMuted,
        marginBottom: 6,
    },
    detailText: {
        fontSize: 15,
        color: COLORS.text,
        lineHeight: 22,
    },
    actionBtn: {
        backgroundColor: COLORS.teal,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: "center",
        marginTop: 20,
        shadowColor: COLORS.teal,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    actionBtnText: {
        color: COLORS.bg,
        fontSize: 16,
        fontWeight: "800",
    },
});

export default HomeScreen;

/**
 * Nizam-i Sifa — Profil Sayfası
 * ================================
 * - Kullanıcı bilgileri
 * - İyileşme ilerlemesi / skor
 * - Randevu geçmişi (tümü)
 * - Uygulama ayarları
 * - Çıkış yap
 */

import React, { useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Switch,
    Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";

const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    cardBorder: "#1E3A5F",
    teal: "#4ECDC4",
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    textSub: "#A0C0DC",
    orange: "#FF6B35",
    purple: "#8B5CF6",
    green: "#22C55E",
    red: "#EF4444",
};

// ─── İlerleme Çubuğu ─────────────────────────────────────────────
const ProgressBar = ({ label, value, color }) => (
    <View style={styles.progressItem}>
        <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>{label}</Text>
            <Text style={[styles.progressValue, { color }]}>{value}%</Text>
        </View>
        <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${value}%`, backgroundColor: color }]} />
        </View>
    </View>
);

// ─── Randevu Satırı ───────────────────────────────────────────────
const AppointmentRow = ({ appt }) => (
    <View style={styles.apptRow}>
        <View style={styles.apptDot} />
        <View style={styles.apptRowInfo}>
            <Text style={styles.apptRowDoctor}>{appt.doctorName}</Text>
            <Text style={styles.apptRowSpec}>{appt.specialty} — {appt.date}</Text>
        </View>
        <Text style={[styles.apptRowStatus, { color: appt.status === "completed" ? COLORS.green : COLORS.orange }]}>
            {appt.status === "completed" ? "✅" : "⏳"}
        </Text>
    </View>
);

// ─── Ayar Satırı ─────────────────────────────────────────────────
const SettingRow = ({ icon, label, value, onValueChange, onPress, danger }) => (
    <TouchableOpacity style={styles.settingRow} onPress={onPress} activeOpacity={onValueChange ? 1 : 0.7}>
        <Text style={styles.settingIcon}>{icon}</Text>
        <Text style={[styles.settingLabel, danger && { color: COLORS.red }]}>{label}</Text>
        {onValueChange !== undefined ? (
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: COLORS.cardBorder, true: COLORS.teal }}
                thumbColor={value ? "#fff" : "#5A7EA0"}
            />
        ) : (
            <Text style={styles.settingArrow}>›</Text>
        )}
    </TouchableOpacity>
);

// ─── Ana Bileşen ─────────────────────────────────────────────────
const ProfileScreen = () => {
    const insets = useSafeAreaInsets();
    const { user, userProfile, logout } = useAuth();

    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [darkMode, setDarkMode] = useState(true);

    const firstName = userProfile?.firstName || "Kullanıcı";
    const lastName = userProfile?.lastName || "";
    const email = user?.email || "";
    const healingScore = userProfile?.healingScore ?? 65;

    const demoAppointments = userProfile?.appointments?.length > 0
        ? userProfile.appointments
        : [
            { doctorName: "Dr. Ahmet Yılmaz", specialty: "Dahiliye", date: "15 Şub 2026", status: "completed" },
            { doctorName: "Dr. Fatma Kaya", specialty: "Kardiyoloji", date: "28 Şub 2026", status: "completed" },
            { doctorName: "Dr. Murat Çelik", specialty: "Nöroloji", date: "10 Mar 2026", status: "upcoming" },
        ];

    const handleLogout = () => {
        Alert.alert(
            "Çıkış Yap",
            "Hesabınızdan çıkış yapmak istediğinize emin misiniz?",
            [
                { text: "İptal", style: "cancel" },
                { text: "Çıkış Yap", style: "destructive", onPress: logout },
            ]
        );
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* ── Profil Başlığı ──────────────────────────────── */}
                <View style={styles.profileHeader}>
                    <View style={styles.avatarLarge}>
                        <Text style={styles.avatarLargeText}>
                            {firstName.charAt(0).toUpperCase()}{lastName.charAt(0)?.toUpperCase()}
                        </Text>
                    </View>
                    <Text style={styles.profileName}>{firstName} {lastName}</Text>
                    <Text style={styles.profileEmail}>{email}</Text>
                    <View style={styles.profileBadge}>
                        <Text style={styles.profileBadgeText}>🏥 Hasta</Text>
                    </View>
                </View>

                {/* ── İyileşme Skoru ──────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📊 İyileşme İlerlemesi</Text>
                    <View style={styles.healingScoreCard}>
                        <View style={styles.scoreCircle}>
                            <Text style={styles.scoreValue}>{healingScore}</Text>
                            <Text style={styles.scoreUnit}>/100</Text>
                        </View>
                        <View style={styles.progressBars}>
                            <ProgressBar label="Semptom Azalması" value={72} color={COLORS.green} />
                            <ProgressBar label="İlaç Uyumu" value={88} color={COLORS.teal} />
                            <ProgressBar label="Yan Etki Kontrolü" value={55} color={COLORS.orange} />
                            <ProgressBar label="Genel Durum" value={healingScore} color={COLORS.purple} />
                        </View>
                    </View>
                </View>

                {/* ── Randevu Geçmişi ─────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>🗓️ Randevu Geçmişi</Text>
                    <View style={styles.apptCard}>
                        {demoAppointments.map((appt, idx) => (
                            <AppointmentRow key={idx} appt={appt} />
                        ))}
                    </View>
                </View>

                {/* ── İstatistikler ────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📈 Bu Ay</Text>
                    <View style={styles.statsRow}>
                        <View style={[styles.statCard, { borderTopColor: COLORS.teal }]}>
                            <Text style={styles.statNum}>12</Text>
                            <Text style={styles.statLbl}>Rapor</Text>
                        </View>
                        <View style={[styles.statCard, { borderTopColor: COLORS.orange }]}>
                            <Text style={styles.statNum}>3</Text>
                            <Text style={styles.statLbl}>Randevu</Text>
                        </View>
                        <View style={[styles.statCard, { borderTopColor: COLORS.green }]}>
                            <Text style={styles.statNum}>98%</Text>
                            <Text style={styles.statLbl}>İlaç Uyumu</Text>
                        </View>
                    </View>
                </View>

                {/* ── Ayarlar ──────────────────────────────────────── */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>⚙️ Ayarlar</Text>
                    <View style={styles.settingsCard}>
                        <SettingRow icon="🔔" label="Bildirimler" value={notificationsEnabled} onValueChange={setNotificationsEnabled} />
                        <View style={styles.separator} />
                        <SettingRow icon="🌙" label="Koyu Tema" value={darkMode} onValueChange={setDarkMode} />
                        <View style={styles.separator} />
                        <SettingRow icon="👤" label="Profil Düzenle" onPress={() => { }} />
                        <View style={styles.separator} />
                        <SettingRow icon="🔒" label="Gizlilik" onPress={() => { }} />
                        <View style={styles.separator} />
                        <SettingRow icon="❓" label="Yardım & Destek" onPress={() => { }} />
                        <View style={styles.separator} />
                        <SettingRow icon="🚪" label="Çıkış Yap" onPress={handleLogout} danger />
                    </View>
                </View>

                {/* Version */}
                <Text style={styles.version}>Nizam-i Şifa v0.1.0</Text>
                <View style={{ height: 20 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: COLORS.bg },

    profileHeader: {
        alignItems: "center",
        paddingVertical: 28,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.cardBorder,
        marginBottom: 8,
    },
    avatarLarge: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: COLORS.teal,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 14,
        shadowColor: COLORS.teal,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
    },
    avatarLargeText: { fontSize: 32, fontWeight: "800", color: "#0A1628" },
    profileName: { fontSize: 24, fontWeight: "800", color: COLORS.text, marginBottom: 4 },
    profileEmail: { fontSize: 14, color: COLORS.textMuted, marginBottom: 10 },
    profileBadge: {
        backgroundColor: COLORS.teal + "22",
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 5,
        borderWidth: 1,
        borderColor: COLORS.teal,
    },
    profileBadgeText: { color: COLORS.teal, fontSize: 13, fontWeight: "700" },

    section: { paddingHorizontal: 16, marginBottom: 20 },
    sectionTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text, marginBottom: 12, marginTop: 12 },

    // Healing Score
    healingScoreCard: {
        backgroundColor: COLORS.card,
        borderRadius: 18,
        padding: 18,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    scoreCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.purple + "22",
        borderWidth: 3,
        borderColor: COLORS.purple,
        justifyContent: "center",
        alignItems: "center",
    },
    scoreValue: { fontSize: 24, fontWeight: "800", color: COLORS.purple },
    scoreUnit: { fontSize: 11, color: COLORS.textMuted },
    progressBars: { flex: 1, gap: 10 },
    progressItem: { gap: 4 },
    progressHeader: { flexDirection: "row", justifyContent: "space-between" },
    progressLabel: { fontSize: 11, color: COLORS.textMuted },
    progressValue: { fontSize: 11, fontWeight: "700" },
    progressBg: {
        height: 6,
        backgroundColor: COLORS.cardBorder,
        borderRadius: 3,
        overflow: "hidden",
    },
    progressFill: { height: "100%", borderRadius: 3 },

    // Appointments
    apptCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        gap: 14,
    },
    apptRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    apptDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.teal },
    apptRowInfo: { flex: 1 },
    apptRowDoctor: { fontSize: 14, fontWeight: "700", color: COLORS.text },
    apptRowSpec: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
    apptRowStatus: { fontSize: 18 },

    // Stats
    statsRow: { flexDirection: "row", gap: 10 },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.card,
        borderRadius: 14,
        padding: 14,
        alignItems: "center",
        borderTopWidth: 3,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
    },
    statNum: { fontSize: 24, fontWeight: "800", color: COLORS.text },
    statLbl: { fontSize: 11, color: COLORS.textMuted, marginTop: 4, textAlign: "center" },

    // Settings
    settingsCard: {
        backgroundColor: COLORS.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: COLORS.cardBorder,
        overflow: "hidden",
    },
    settingRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 15,
        gap: 12,
    },
    settingIcon: { fontSize: 20, width: 28, textAlign: "center" },
    settingLabel: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: "500" },
    settingArrow: { fontSize: 22, color: COLORS.textMuted },
    separator: { height: 1, backgroundColor: COLORS.cardBorder, marginHorizontal: 16 },

    version: { textAlign: "center", color: COLORS.textMuted, fontSize: 12, marginTop: 8 },
});

export default ProfileScreen;

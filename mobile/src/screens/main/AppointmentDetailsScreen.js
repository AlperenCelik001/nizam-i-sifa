import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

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
};

export default function AppointmentDetailsScreen() {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const route = useRoute();
    const { user } = useAuth();
    const { appointment } = route.params || {};

    const [loading, setLoading] = useState(false);

    if (!appointment) {
        return (
            <View style={[styles.container, { paddingTop: insets.top, justifyContent: "center", alignItems: "center" }]}>
                <Text style={{ color: "white" }}>Randevu verisi bulunamadı.</Text>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButtonInline}>
                    <Text style={{ color: "white" }}>Geri Dön</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const handleCancel = async () => {
        Alert.alert(
            "Randevu İptali",
            "Bu randevuyu iptal etmek istediğinize emin misiniz?",
            [
                { text: "Vazgeç", style: "cancel" },
                {
                    text: "Evet, İptal Et",
                    style: "destructive",
                    onPress: async () => {
                        setLoading(true);
                        try {
                            const res = await api.delete(`/patients/${user.uid}/appointments/${appointment.id || appointment.appointment_id}`);
                            if (res.data.status === "success") {
                                Alert.alert("Başarılı", "Randevunuz iptal edildi.");
                                navigation.navigate("Home", { refresh: true });
                            }
                        } catch (error) {
                            console.error("Randevu iptal hatası:", error);
                            Alert.alert("Hata", "Randevu iptal edilemedi.");
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const isPast = new Date(appointment.date) < new Date();
    const canCancel = appointment.status === "pending" && !isPast;

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnCircle}>
                    <Text style={styles.backBtnText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Randevu Detayı</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.detailsCard}>
                    <View style={styles.dateSection}>
                        <Text style={styles.dateDay}>{new Date(appointment.date).getDate()}</Text>
                        <Text style={styles.dateMonth}>
                            {new Date(appointment.date).toLocaleDateString("tr-TR", { month: "short" })}
                        </Text>
                    </View>
                    <View style={styles.mainInfo}>
                        <Text style={styles.doctorName}>{appointment.doctor_name || "Dr. Bilinmiyor"}</Text>
                        <Text style={styles.specialization}>{appointment.specialization || "Bölüm Belirtilmemiş"}</Text>
                        <View style={styles.statusBadge}>
                            <Text style={[styles.statusText, appointment.status === "cancelled" && { color: COLORS.red }]}>
                                {appointment.status === "pending" ? "Bekliyor" :
                                    appointment.status === "came" ? "Tamamlandı" :
                                        appointment.status === "no_show" ? "Gelmedi" : "İptal Edildi"}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>🏥 Hastane</Text>
                    <Text style={styles.infoValue}>{appointment.hospital || "Ankara Şehir Hastanesi"}</Text>
                </View>

                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>⏰ Saat</Text>
                    <Text style={styles.infoValue}>
                        {new Date(appointment.date).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                </View>

                <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>📝 Notlar</Text>
                    <Text style={styles.infoValue}>{appointment.notes || "Not eklenmemiş."}</Text>
                </View>

                {canCancel && (
                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={handleCancel}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text style={styles.cancelButtonText}>Randevuyu İptal Et</Text>
                        )}
                    </TouchableOpacity>
                )}

                {appointment.status === "cancelled" && (
                    <View style={styles.cancelledBox}>
                        <Text style={styles.cancelledText}>Bu randevu iptal edilmiştir.</Text>
                    </View>
                )}

                {isPast && appointment.status === "pending" && (
                    <View style={styles.pastBox}>
                        <Text style={styles.pastText}>Bu randevunun tarihi geçmiştir.</Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 20 },
    backBtnCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
    backBtnText: { color: "white", fontSize: 18, fontWeight: "bold" },
    headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
    content: { padding: 20 },
    detailsCard: { flexDirection: "row", backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 25, borderWidth: 1, borderColor: COLORS.cardBorder },
    dateSection: { width: 60, height: 70, backgroundColor: "rgba(78,205,196,0.1)", borderRadius: 15, alignItems: "center", justifyContent: "center", marginRight: 15 },
    dateDay: { color: COLORS.teal, fontSize: 24, fontWeight: "bold" },
    dateMonth: { color: COLORS.teal, fontSize: 12, textTransform: "uppercase" },
    mainInfo: { flex: 1, justifyContent: "center" },
    doctorName: { color: "white", fontSize: 18, fontWeight: "bold" },
    specialization: { color: COLORS.textMuted, fontSize: 14, marginTop: 4 },
    statusBadge: { marginTop: 8 },
    statusText: { color: COLORS.teal, fontSize: 12, fontWeight: "bold" },
    infoRow: { marginBottom: 20, backgroundColor: "rgba(255,255,255,0.03)", padding: 15, borderRadius: 12 },
    infoLabel: { color: COLORS.textMuted, fontSize: 12, marginBottom: 5, textTransform: "uppercase" },
    infoValue: { color: "white", fontSize: 16, fontWeight: "500" },
    cancelButton: { marginTop: 30, backgroundColor: "rgba(239, 68, 68, 0.15)", borderWidth: 1, borderColor: COLORS.red, padding: 18, borderRadius: 15, alignItems: "center" },
    cancelButtonText: { color: COLORS.red, fontSize: 16, fontWeight: "bold" },
    cancelledBox: { marginTop: 30, padding: 15, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 12, alignItems: "center" },
    cancelledText: { color: COLORS.textMuted, fontSize: 14, fontStyle: "italic" },
    pastBox: { marginTop: 30, padding: 15, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 12, alignItems: "center" },
    pastText: { color: COLORS.orange, fontSize: 14, fontStyle: "italic" },
    backButtonInline: { marginTop: 20, padding: 12, backgroundColor: COLORS.teal, borderRadius: 8 }
});

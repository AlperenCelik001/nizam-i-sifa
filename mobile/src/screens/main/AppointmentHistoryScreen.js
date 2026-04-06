import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const COLORS = {
    bg: "#0A1628",
    card: "#0D1F3C",
    teal: "#4ECDC4",
    orange: "#FF6B35",
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    border: "rgba(255,255,255,0.1)",
};

export default function AppointmentHistoryScreen() {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { user } = useAuth();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const res = await api.get(`patients/${user.uid}/appointments`);
                setAppointments(res.data || []);
            } catch (error) {
                console.error("Appointments error:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAppointments();
    }, [user.uid]);

    const renderAppointmentItem = ({ item }) => {
        const dateObj = new Date(item.date);
        const isPast = dateObj < new Date();

        return (
            <TouchableOpacity
                style={styles.appCard}
                onPress={() => navigation.navigate("AppointmentDetails", { appointment: item })}
            >
                <View style={styles.appDateBox}>
                    <Text style={styles.appDay}>{dateObj.getDate()}</Text>
                    <Text style={styles.appMonth}>{dateObj.toLocaleDateString("tr-TR", { month: "short" })}</Text>
                </View>
                <View style={styles.appInfo}>
                    <Text style={styles.appDoctor}>{item.doctor_name || "Hekim Belirtilmemiş"}</Text>
                    <Text style={styles.appSpec}>{item.specialty || item.specialization || "Bölüm Belirtilmemiş"}</Text>
                    <View style={styles.statusRow}>
                        <Text style={[styles.appStatus, item.status === 'cancelled' && { color: '#EF4444' }]}>
                            {item.status === 'pending' ? 'Bekliyor' :
                                item.status === 'came' ? 'Tamamlandı' :
                                    item.status === 'no_show' ? 'Gelmedi' : 'İptal'}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity
                    style={styles.rebookBtn}
                    onPress={() => navigation.navigate("AppointmentBooking", {
                        specialtyCode: item.specialty || item.specialization,
                        selectedDoctorId: item.doctor_id
                    })}
                >
                    <Text style={styles.rebookText}>Tekrar</Text>
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Randevularım</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.loading}>
                    <ActivityIndicator size="large" color={COLORS.teal} />
                </View>
            ) : appointments.length === 0 ? (
                <View style={styles.empty}>
                    <Text style={styles.emptyText}>Henüz bir randevunuz bulunmamaktadır.</Text>
                </View>
            ) : (
                <FlatList
                    data={appointments}
                    renderItem={renderAppointmentItem}
                    keyExtractor={(item, index) => item.id || index.toString()}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 20 },
    backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
    backButtonText: { color: "white", fontSize: 18, fontWeight: "bold" },
    headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
    loading: { flex: 1, justifyContent: "center" },
    empty: { flex: 1, justifyContent: "center", alignItems: "center" },
    emptyText: { color: COLORS.textMuted },
    list: { padding: 20 },
    appCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.card,
        borderRadius: 15,
        padding: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    appDateBox: { width: 50, height: 55, backgroundColor: "rgba(78,205,196,0.1)", borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 15 },
    appDay: { color: COLORS.teal, fontSize: 20, fontWeight: "bold" },
    appMonth: { color: COLORS.teal, fontSize: 10, textTransform: "uppercase" },
    appInfo: { flex: 1 },
    appDoctor: { color: "white", fontSize: 16, fontWeight: "bold" },
    appSpec: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
    statusRow: { marginTop: 6 },
    appStatus: { color: COLORS.teal, fontSize: 11, fontWeight: "bold" },
    rebookBtn: { backgroundColor: "rgba(255,107,53,0.15)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: COLORS.orange },
    rebookText: { color: COLORS.orange, fontSize: 12, fontWeight: "bold" },
});

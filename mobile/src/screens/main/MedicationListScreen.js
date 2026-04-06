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
    text: "#FFFFFF",
    textMuted: "#5A7EA0",
    border: "rgba(255,255,255,0.1)",
};

export default function MedicationListScreen() {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { user, userProfile } = useAuth();
    const [medications, setMedications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMeds = async () => {
            try {
                const res = await api.get(`patients/${user.uid}/prescriptions`);
                setMedications(res.data || []);
            } catch (error) {
                console.error("Medications error:", error);
                // Fallback to profile
                setMedications(userProfile?.medications || []);
            } finally {
                setLoading(false);
            }
        };
        fetchMeds();
    }, [user.uid]);

    const renderMedItem = ({ item }) => (
        <TouchableOpacity
            style={styles.medCard}
            onPress={() => navigation.navigate("MedicationDetails", { medication: item })}
        >
            <View style={styles.medIconWrapper}>
                <Text style={styles.medIcon}>💊</Text>
            </View>
            <View style={styles.medInfo}>
                <Text style={styles.medName}>{item.medication_name || item.name}</Text>
                <Text style={styles.medDoc}>{item.doctor_name || item.doctorName || "Hekim Belirtilmemiş"}</Text>
                <Text style={styles.medDate}>{item.date || "Şimdi"}</Text>
            </View>
            <Text style={styles.arrow}>{">"}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Aktif İlaçlarım</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.loading}>
                    <ActivityIndicator size="large" color={COLORS.teal} />
                </View>
            ) : medications.length === 0 ? (
                <View style={styles.empty}>
                    <Text style={styles.emptyText}>Aktif bir ilacınız bulunmamaktadır.</Text>
                </View>
            ) : (
                <FlatList
                    data={medications}
                    renderItem={renderMedItem}
                    keyExtractor={(item, index) => index.toString()}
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
    medCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: COLORS.card,
        borderRadius: 15,
        padding: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    medIconWrapper: { width: 50, height: 50, borderRadius: 25, backgroundColor: "rgba(78,205,196,0.1)", alignItems: "center", justifyContent: "center", marginRight: 15 },
    medIcon: { fontSize: 24 },
    medInfo: { flex: 1 },
    medName: { color: "white", fontSize: 16, fontWeight: "bold" },
    medDoc: { color: COLORS.teal, fontSize: 13, marginTop: 2 },
    medDate: { color: COLORS.textMuted, fontSize: 11, marginTop: 4 },
    arrow: { color: COLORS.textMuted, fontSize: 18, fontWeight: "bold" },
});

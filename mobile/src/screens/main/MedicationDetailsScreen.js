import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function MedicationDetailsScreen() {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const route = useRoute();
    const { medication } = route.params || {};

    if (!medication) {
        return (
            <View style={[styles.container, { paddingTop: insets.top, justifyContent: "center", alignItems: "center" }]}>
                <Text style={{ color: "white" }}>İlaç verisi bulunamadı.</Text>
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20, padding: 10, backgroundColor: "#4ECDC4", borderRadius: 8 }}>
                    <Text>Geri Dön</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>İlaç Detayları</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.medCard}>
                    <View style={styles.medIconWrapper}>
                        <Text style={styles.medIcon}>💊</Text>
                    </View>
                    <View style={styles.medInfo}>
                        <Text style={styles.medName}>{medication.name || medication.medication_name || "Bilinmeyen İlaç"}</Text>
                        <Text style={styles.medDosage}>{medication.dosage || "Dozaj belirtilmemiş"}</Text>
                        {medication.active && (
                            <View style={styles.activeBadge}>
                                <Text style={styles.activeText}>Aktif Tedavi</Text>
                            </View>
                        )}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>👨‍⚕️ Doktor Bilgisi</Text>
                    <Text style={styles.sectionText}>{medication.doctorName || "Sistem Kaydı"}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📅 Yazılış Tarihi</Text>
                    <Text style={styles.sectionText}>{medication.date || "Bilinmiyor"}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>🩺 Tanı / Ön Analiz / Notlar</Text>
                    <Text style={styles.sectionText}>{medication.diagnosis || "Doktor tarafından not girilmemiş."}</Text>
                </View>

                <View style={styles.warningBox}>
                    <Text style={styles.warningTitle}>⚠️ Yan Etkiler Hakkında</Text>
                    <Text style={styles.warningText}>
                        Bu ilacı kullanırken Beklenmeyen bir yan etki görürseniz lütfen Rapor sistemini
                        kullanarak bildiriniz. AI modelimiz sizi olası risklere karşı erken uyaracaktır.
                    </Text>
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0A1628",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    backButtonText: {
        color: "white",
        fontSize: 18,
        fontWeight: "bold",
    },
    headerTitle: {
        color: "white",
        fontSize: 18,
        fontWeight: "bold",
    },
    content: {
        padding: 20,
        paddingBottom: 100
    },
    medCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 20,
        padding: 20,
        marginBottom: 30,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    medIconWrapper: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: "rgba(78,205,196,0.1)",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 15,
    },
    medIcon: {
        fontSize: 30,
    },
    medInfo: {
        flex: 1,
    },
    medName: {
        color: "white",
        fontSize: 22,
        fontWeight: "bold",
    },
    medDosage: {
        color: "#5A7EA0",
        fontSize: 16,
        marginTop: 5,
    },
    activeBadge: {
        marginTop: 10,
        backgroundColor: "rgba(78,205,196,0.2)",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
        alignSelf: "flex-start",
    },
    activeText: {
        color: "#4ECDC4",
        fontSize: 12,
        fontWeight: "bold",
    },
    section: {
        marginBottom: 25,
    },
    sectionTitle: {
        color: "#5A7EA0",
        fontSize: 14,
        fontWeight: "bold",
        marginBottom: 8,
        textTransform: "uppercase"
    },
    sectionText: {
        color: "white",
        fontSize: 16,
        lineHeight: 24,
    },
    warningBox: {
        marginTop: 20,
        backgroundColor: "rgba(239, 68, 68, 0.1)",
        padding: 20,
        borderRadius: 15,
        borderLeftWidth: 4,
        borderLeftColor: "#EF4444",
    },
    warningTitle: {
        color: "#EF4444",
        fontSize: 16,
        fontWeight: "bold",
        marginBottom: 10,
    },
    warningText: {
        color: "#FFB0B0",
        fontSize: 14,
        lineHeight: 22,
    }
});

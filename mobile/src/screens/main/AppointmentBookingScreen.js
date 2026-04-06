import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import api from "../../services/api";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";

export default function AppointmentBookingScreen({ route }) {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const { user } = useAuth();

    // Yönlendirmeden gelen filtreler
    const { specialtyCode, specialists, selectedDoctorId } = route?.params || {};

    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDoctor, setSelectedDoctor] = useState(null);

    // Takvim
    const [dates, setDates] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedTime, setSelectedTime] = useState(null);
    const [dailySlots, setDailySlots] = useState([]);
    const [fetchingSlots, setFetchingSlots] = useState(false);

    useEffect(() => {
        loadDoctors();
        generateDates();
    }, []);

    // Seçilen doktor ve tarih değiştiğinde boş saatleri sorgula
    useEffect(() => {
        if (selectedDoctor && selectedDate) {
            fetchOccupiedTimes(selectedDoctor.doctor_id || selectedDoctor.id, selectedDate);
        } else {
            setDailySlots([]);
        }
        setSelectedTime(null);
    }, [selectedDoctor, selectedDate]);

    const generateDates = () => {
        const slots = [];
        for (let i = 1; i <= 5; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            slots.push(d);
        }
        setDates(slots);
    };

    const fetchOccupiedTimes = async (doctorId, dateObj) => {
        try {
            setFetchingSlots(true);
            // Tarihi YYYY-MM-DD olarak düzelt
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;

            const res = await api.get(`doctor/${doctorId}/availability?date=${dateStr}`);
            // Backend artık `slots` dizisi dönüyor: [{ time: "08:00", is_occupied: false }, ...]
            setDailySlots(res.data.slots || []);
        } catch (error) {
            console.error("Saatler çekilemedi:", error);
            setDailySlots([]);
        } finally {
            setFetchingSlots(false);
        }
    };

    const loadDoctors = async () => {
        try {
            const res = await api.get("doctors");
            let allDocs = res.data || [];

            // Eğer belirli bir bölge uzmanları istediyse filtrele
            if (specialists && specialists.length > 0) {
                allDocs = allDocs.filter(doc => {
                    const docSpec = (doc.specialty || "").toLowerCase().trim();
                    return specialists.some(spec => {
                        const s = spec.toLowerCase().trim();
                        return docSpec.includes(s) || s.includes(docSpec);
                    });
                });
            }
            // Başka bir fallback filtre (mhrsCode vb.)
            else if (specialtyCode) {
                allDocs = allDocs.filter(doc => {
                    const docSpec = (doc.specialty || "").toLowerCase().trim();
                    const sCode = specialtyCode.toLowerCase().trim();
                    return docSpec.includes(sCode) || sCode.includes(docSpec);
                });
            }

            setDoctors(allDocs);

            if (allDocs.length === 1) {
                setSelectedDoctor(allDocs[0]);
            } else if (selectedDoctorId) {
                const found = allDocs.find(d => (d.doctor_id || d.id) === selectedDoctorId);
                if (found) setSelectedDoctor(found);
            }
        } catch (error) {
            console.error("Doktorlar yüklenemedi:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleBook = async () => {
        if (!selectedDoctor || !selectedDate || !selectedTime) {
            Alert.alert("Eksik Bilgi", "Lütfen doktor, tarih ve saat seçin.");
            return;
        }

        try {
            setLoading(true);
            const formattedDate = new Date(selectedDate);
            const [hours, mins] = selectedTime.split(":");
            formattedDate.setHours(parseInt(hours, 10), parseInt(mins, 10), 0);

            // Saat seçildikten sonra locale ayarlamaları için timezone offet
            const offset = formattedDate.getTimezoneOffset() * 60000;
            const finalISOInfo = new Date(formattedDate.getTime() - offset).toISOString();

            // Randevuyu oluştur API'ye at
            const patientId = user?.uid || "current";
            await api.post(`patients/${patientId}/appointments`, {
                doctor_id: selectedDoctor.id || selectedDoctor.doctor_id,
                doctor_name: selectedDoctor.name,
                specialty: selectedDoctor.specialty,
                date: finalISOInfo,
                notes: "Mobil uygulamadan alındı."
            });

            Alert.alert("Başarılı", "Randevunuz oluşturuldu.", [
                { text: "Tamam", onPress: () => navigation.goBack() }
            ]);
        } catch (error) {
            // Ban cezası varsa API'den 403 ile gelir
            Alert.alert("Hata", error.response?.data?.detail || "Randevu oluşturulamadı.");
        } finally {
            setLoading(false);
        }
    };

    if (loading && doctors.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
        );
    }

    const availableTimes = ["09:00", "10:00", "11:30", "13:45", "15:00", "16:30"];

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{"<"}</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Randevu Al</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.sectionTitle}>1. Doktor Seçimi</Text>
                {doctors.map(dr => (
                    <TouchableOpacity
                        key={dr.doctor_id || dr.id}
                        style={[styles.card, (selectedDoctor?.doctor_id || selectedDoctor?.id) === (dr.doctor_id || dr.id) && styles.cardSelected]}
                        onPress={() => setSelectedDoctor(dr)}
                    >
                        <Text style={styles.doctorName}>{dr.name}</Text>
                        <Text style={styles.doctorSpec}>{dr.specialty}</Text>
                    </TouchableOpacity>
                ))}

                <Text style={styles.sectionTitle}>2. Tarih Seçimi</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
                    {dates.map((d, index) => {
                        const isSelected = selectedDate === d;
                        return (
                            <TouchableOpacity
                                key={index}
                                style={[styles.dateCard, isSelected && styles.dateCardSelected]}
                                onPress={() => setSelectedDate(d)}
                            >
                                <Text style={[styles.dateDayName, isSelected && { color: "#0A1628" }]}>
                                    {d.toLocaleDateString("tr-TR", { weekday: "short" })}
                                </Text>
                                <Text style={[styles.dateDayNum, isSelected && { color: "#0A1628" }]}>
                                    {d.getDate()}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <Text style={styles.sectionTitle}>3. Saat Seçimi (20 Dakikalık Periyotlar)</Text>

                {fetchingSlots ? (
                    <ActivityIndicator size="small" color="#4ECDC4" style={{ marginTop: 20 }} />
                ) : (
                    <View style={styles.timeGrid}>
                        {dailySlots.length > 0 ? (
                            dailySlots.map((slot, idx) => {
                                const isOccupied = slot.is_occupied;
                                const time = slot.time;
                                return (
                                    <TouchableOpacity
                                        key={`slot-${time}-${idx}`}
                                        style={[
                                            styles.timeCard,
                                            selectedTime === time && styles.timeCardSelected,
                                            isOccupied && styles.timeCardOccupied
                                        ]}
                                        onPress={() => setSelectedTime(time)}
                                        disabled={isOccupied}
                                    >
                                        <Text style={[
                                            styles.timeText,
                                            selectedTime === time && { color: "#0A1628" },
                                            isOccupied && styles.timeTextOccupied
                                        ]}>{time}</Text>
                                        {isOccupied && <Text style={styles.occupiedBadge}>Dolu</Text>}
                                    </TouchableOpacity>
                                )
                            })
                        ) : (
                            <Text style={styles.emptySlotText}>
                                {selectedDate ? "Bu tarih için uygun seans yok." : "Lütfen önce tarih seçin."}
                            </Text>
                        )}
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.bookBtn, loading && { opacity: 0.5 }]}
                    onPress={handleBook}
                    disabled={loading}
                >
                    <Text style={styles.bookBtnText}>
                        {loading ? "Bekleyiniz..." : "Randevuyu Onayla"}
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0A1628",
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: "#0A1628",
        justifyContent: "center",
        alignItems: "center",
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
    sectionTitle: {
        color: "#5A7EA0",
        fontSize: 14,
        fontWeight: "bold",
        marginBottom: 10,
        marginTop: 20,
        textTransform: "uppercase"
    },
    card: {
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 15,
        padding: 20,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    cardSelected: {
        borderColor: "#4ECDC4",
        backgroundColor: "rgba(78,205,196,0.1)",
    },
    doctorName: {
        color: "white",
        fontSize: 16,
        fontWeight: "bold",
    },
    doctorSpec: {
        color: "#4ECDC4",
        fontSize: 14,
        marginTop: 5,
    },
    dateScroll: {
        flexDirection: "row",
    },
    dateCard: {
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 10,
        padding: 15,
        marginRight: 10,
        alignItems: "center",
        justifyContent: "center",
        width: 70,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    dateCardSelected: {
        backgroundColor: "#4ECDC4",
        borderColor: "#4ECDC4",
    },
    dateDayName: {
        color: "#5A7EA0",
        fontSize: 12,
        marginBottom: 5,
    },
    dateDayNum: {
        color: "white",
        fontSize: 20,
        fontWeight: "bold",
    },
    timeGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    timeCard: {
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        width: "30%",
        alignItems: "center",
    },
    timeCardSelected: {
        backgroundColor: "#4ECDC4",
        borderColor: "#4ECDC4",
    },
    timeText: {
        color: "white",
        fontWeight: "bold",
    },
    emptySlotText: {
        color: "#5A7EA0",
        fontStyle: "italic",
        marginTop: 10,
    },
    bookBtn: {
        backgroundColor: "#4ECDC4",
        borderRadius: 15,
        padding: 18,
        alignItems: "center",
        marginTop: 40,
    },
    bookBtnText: {
        color: "#0A1628",
        fontSize: 16,
        fontWeight: "bold",
    },
    timeCardOccupied: {
        backgroundColor: "rgba(255,255,255,0.02)",
        borderColor: "rgba(255,255,255,0.05)",
        opacity: 0.5
    },
    timeTextOccupied: {
        color: "#5A7EA0",
        textDecorationLine: "line-through"
    },
    occupiedBadge: {
        fontSize: 10,
        color: "#EF4444",
        fontWeight: "bold",
        marginTop: 4
    }
});

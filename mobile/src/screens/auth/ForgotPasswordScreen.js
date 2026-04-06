/**
 * Nizam-i Sifa — Şifremi Unuttum Ekranı
 * ========================================
 * Firebase Auth ile e-mail üzerinden şifre sıfırlama.
 */

import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";

const ForgotPasswordScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { resetPassword } = useAuth();
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleReset = async () => {
        if (!email.trim()) {
            Alert.alert("Eksik Bilgi", "Lütfen e-posta adresinizi girin.");
            return;
        }
        setLoading(true);
        try {
            await resetPassword(email.trim());
            setSent(true);
        } catch (error) {
            let msg = "Şifre sıfırlama e-postası gönderilemedi.";
            if (error.code === "auth/user-not-found") msg = "Bu e-posta ile kayıtlı kullanıcı bulunamadı.";
            else if (error.code === "auth/invalid-email") msg = "Geçersiz e-posta adresi.";
            Alert.alert("Hata", msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.root}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView
                contentContainerStyle={[styles.container, { paddingTop: insets.top + 40 }]}
                keyboardShouldPersistTaps="handled"
            >
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Text style={styles.backText}>← Geri</Text>
                </TouchableOpacity>

                <View style={styles.iconArea}>
                    <Text style={styles.icon}>🔐</Text>
                </View>

                <Text style={styles.title}>Şifremi Unuttum</Text>

                {!sent ? (
                    <>
                        <Text style={styles.desc}>
                            Kayıtlı e-posta adresinizi girin. Şifre sıfırlama bağlantısı gönderelim.
                        </Text>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>E-posta Adresi</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="ornek@email.com"
                                placeholderTextColor="#4A637A"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>
                        <TouchableOpacity
                            style={[styles.btn, loading && styles.btnDisabled]}
                            onPress={handleReset}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.btnText}>Sıfırlama Linki Gönder</Text>
                            )}
                        </TouchableOpacity>
                    </>
                ) : (
                    <View style={styles.successBox}>
                        <Text style={styles.successEmoji}>✅</Text>
                        <Text style={styles.successTitle}>E-posta Gönderildi!</Text>
                        <Text style={styles.successDesc}>
                            <Text style={styles.emailHighlight}>{email}</Text> adresine şifre sıfırlama bağlantısı gönderildi.
                            {"\n\n"}Spam klasörünüzü de kontrol etmeyi unutmayın.
                        </Text>
                        <TouchableOpacity
                            style={styles.btn}
                            onPress={() => navigation.navigate("Login")}
                        >
                            <Text style={styles.btnText}>Giriş Sayfasına Dön</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#0A1628" },
    container: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 40 },
    backBtn: { marginBottom: 30 },
    backText: { color: "#4ECDC4", fontSize: 16, fontWeight: "600" },
    iconArea: { alignItems: "center", marginBottom: 20 },
    icon: { fontSize: 64 },
    title: { fontSize: 26, fontWeight: "800", color: "#FFFFFF", marginBottom: 12 },
    desc: { fontSize: 14, color: "#5A7EA0", lineHeight: 22, marginBottom: 28 },
    inputGroup: { gap: 6, marginBottom: 20 },
    label: { fontSize: 13, color: "#A0C0DC", fontWeight: "600" },
    input: {
        backgroundColor: "#0D1F3C",
        borderWidth: 1,
        borderColor: "#1E3A5F",
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        color: "#FFFFFF",
        fontSize: 15,
    },
    btn: {
        backgroundColor: "#4ECDC4",
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: "center",
        shadowColor: "#4ECDC4",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    btnDisabled: { opacity: 0.6 },
    btnText: { color: "#0A1628", fontSize: 16, fontWeight: "800" },
    successBox: { alignItems: "center", gap: 12 },
    successEmoji: { fontSize: 60 },
    successTitle: { fontSize: 22, fontWeight: "800", color: "#4ECDC4" },
    successDesc: {
        fontSize: 14,
        color: "#5A7EA0",
        lineHeight: 22,
        textAlign: "center",
        marginBottom: 20,
    },
    emailHighlight: { color: "#FFFFFF", fontWeight: "700" },
});

export default ForgotPasswordScreen;

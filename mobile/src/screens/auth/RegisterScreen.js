/**
 * Nizam-i Sifa — Kayıt Ol Ekranı
 * =================================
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

const RegisterScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { register } = useAuth();

    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);

    const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

    const validate = () => {
        if (!form.firstName.trim() || !form.lastName.trim()) {
            Alert.alert("Eksik Bilgi", "Lütfen adınızı ve soyadınızı girin.");
            return false;
        }
        if (!form.email.trim()) {
            Alert.alert("Eksik Bilgi", "Lütfen e-posta adresinizi girin.");
            return false;
        }
        if (form.password.length < 6) {
            Alert.alert("Geçersiz Şifre", "Şifreniz en az 6 karakter olmalıdır.");
            return false;
        }
        if (form.password !== form.confirmPassword) {
            Alert.alert("Şifre Uyuşmuyor", "Girdiğiniz şifreler birbirinden farklı.");
            return false;
        }
        return true;
    };

    const handleRegister = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            await register({
                email: form.email.trim(),
                password: form.password,
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                phone: form.phone.trim(),
            });
        } catch (error) {
            let msg = "Kayıt oluşturulamadı.";
            if (error.code === "auth/email-already-in-use") msg = "Bu e-posta adresi zaten kullanılıyor.";
            else if (error.code === "auth/invalid-email") msg = "Geçersiz e-posta adresi.";
            else if (error.code === "auth/weak-password") msg = "Şifreniz çok zayıf.";
            Alert.alert("Kayıt Hatası", msg);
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
                contentContainerStyle={[styles.container, { paddingTop: insets.top + 20 }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Başlık */}
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Text style={styles.backText}>← Geri</Text>
                </TouchableOpacity>

                <Text style={styles.title}>Hesap Oluştur</Text>
                <Text style={styles.subtitle}>Sağlığınızı takip etmeye bugün başlayın</Text>

                {/* Form */}
                <View style={styles.form}>
                    {/* Ad Soyad Row */}
                    <View style={styles.row}>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.label}>Ad</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Adınız"
                                placeholderTextColor="#4A637A"
                                value={form.firstName}
                                onChangeText={(v) => update("firstName", v)}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.label}>Soyad</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Soyadınız"
                                placeholderTextColor="#4A637A"
                                value={form.lastName}
                                onChangeText={(v) => update("lastName", v)}
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>E-posta</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="ornek@email.com"
                            placeholderTextColor="#4A637A"
                            value={form.email}
                            onChangeText={(v) => update("email", v)}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Telefon (İsteğe Bağlı)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="+90 555 000 00 00"
                            placeholderTextColor="#4A637A"
                            value={form.phone}
                            onChangeText={(v) => update("phone", v)}
                            keyboardType="phone-pad"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Şifre</Text>
                        <View style={styles.passwordRow}>
                            <TextInput
                                style={[styles.input, styles.passwordInput]}
                                placeholder="En az 6 karakter"
                                placeholderTextColor="#4A637A"
                                value={form.password}
                                onChangeText={(v) => update("password", v)}
                                secureTextEntry={!showPass}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={styles.eyeBtn}
                                onPress={() => setShowPass(!showPass)}
                            >
                                <Text style={styles.eyeText}>{showPass ? "🙈" : "👁"}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Şifre Tekrar</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Şifrenizi tekrar girin"
                            placeholderTextColor="#4A637A"
                            value={form.confirmPassword}
                            onChangeText={(v) => update("confirmPassword", v)}
                            secureTextEntry={!showPass}
                            autoCapitalize="none"
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.registerBtn, loading && styles.btnDisabled]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.registerBtnText}>Kayıt Ol</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Giriş yap */}
                <View style={styles.loginRow}>
                    <Text style={styles.loginText}>Zaten hesabın var mı? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate("Login")}>
                        <Text style={styles.loginLink}>Giriş Yap</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: "#0A1628" },
    container: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
    backBtn: { marginBottom: 20 },
    backText: { color: "#4ECDC4", fontSize: 16, fontWeight: "600" },
    title: { fontSize: 28, fontWeight: "800", color: "#FFFFFF", marginBottom: 6 },
    subtitle: { fontSize: 14, color: "#5A7EA0", marginBottom: 28 },
    form: { gap: 14 },
    row: { flexDirection: "row", gap: 12 },
    inputGroup: { gap: 6 },
    label: { fontSize: 12, color: "#A0C0DC", fontWeight: "600", letterSpacing: 0.3 },
    input: {
        backgroundColor: "#0D1F3C",
        borderWidth: 1,
        borderColor: "#1E3A5F",
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 13,
        color: "#FFFFFF",
        fontSize: 14,
    },
    passwordRow: { position: "relative" },
    passwordInput: { paddingRight: 50 },
    eyeBtn: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
    eyeText: { fontSize: 18 },
    registerBtn: {
        backgroundColor: "#4ECDC4",
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 8,
        shadowColor: "#4ECDC4",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    btnDisabled: { opacity: 0.6 },
    registerBtnText: { color: "#0A1628", fontSize: 16, fontWeight: "800" },
    loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 28 },
    loginText: { color: "#5A7EA0", fontSize: 15 },
    loginLink: { color: "#4ECDC4", fontSize: 15, fontWeight: "800" },
});

export default RegisterScreen;

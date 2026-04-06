/**
 * Nizam-i Sifa — Giriş Ekranı
 * ==============================
 * Instagram benzeri modern tasarım, e-mail/şifre ile Firebase Auth.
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

const LoginScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert("Eksik Bilgi", "Lütfen e-posta ve şifrenizi girin.");
            return;
        }
        setLoading(true);
        try {
            await login(email.trim(), password);
        } catch (error) {
            let msg = "Giriş yapılamadı. Bilgilerinizi kontrol edin.";
            if (error.code === "auth/user-not-found") msg = "Bu e-posta ile kayıtlı kullanıcı bulunamadı.";
            else if (error.code === "auth/wrong-password") msg = "Şifreniz hatalı.";
            else if (error.code === "auth/invalid-email") msg = "Geçersiz e-posta adresi.";
            else if (error.code === "auth/too-many-requests") msg = "Çok fazla hatalı deneme. Lütfen bekleyin.";
            Alert.alert("Giriş Hatası", msg);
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
                showsVerticalScrollIndicator={false}
            >
                {/* Logo / Başlık */}
                <View style={styles.logoArea}>
                    <View style={styles.logoCircle}>
                        <Text style={styles.logoEmoji}>⚕️</Text>
                    </View>
                    <Text style={styles.appName}>Nizam-i Şifa</Text>
                    <Text style={styles.appSubtitle}>Sağlığınızı takip edin, bilinçli yaşayın</Text>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>E-posta</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="ornek@email.com"
                            placeholderTextColor="#4A637A"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Şifre</Text>
                        <View style={styles.passwordRow}>
                            <TextInput
                                style={[styles.input, styles.passwordInput]}
                                placeholder="••••••••"
                                placeholderTextColor="#4A637A"
                                value={password}
                                onChangeText={setPassword}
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

                    {/* Şifremi unuttum */}
                    <TouchableOpacity
                        style={styles.forgotBtn}
                        onPress={() => navigation.navigate("ForgotPassword")}
                    >
                        <Text style={styles.forgotText}>Şifremi Unuttum</Text>
                    </TouchableOpacity>

                    {/* Giriş Butonu */}
                    <TouchableOpacity
                        style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
                        onPress={handleLogin}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.loginBtnText}>Giriş Yap</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Ayırıcı */}
                <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>veya</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* Kayıt ol */}
                <TouchableOpacity
                    style={styles.registerBtn}
                    onPress={() => navigation.navigate("Register")}
                >
                    <Text style={styles.registerBtnText}>Hesabın yok mu? </Text>
                    <Text style={styles.registerBtnHighlight}>Kayıt Ol</Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: "#0A1628",
    },
    container: {
        flexGrow: 1,
        paddingHorizontal: 28,
        paddingBottom: 40,
    },
    logoArea: {
        alignItems: "center",
        marginBottom: 40,
    },
    logoCircle: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: "#0D2A4A",
        borderWidth: 2,
        borderColor: "#4ECDC4",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 16,
        shadowColor: "#4ECDC4",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    logoEmoji: {
        fontSize: 40,
    },
    appName: {
        fontSize: 30,
        fontWeight: "800",
        color: "#FFFFFF",
        letterSpacing: 0.5,
    },
    appSubtitle: {
        fontSize: 13,
        color: "#5A7EA0",
        marginTop: 6,
        textAlign: "center",
    },
    form: {
        gap: 16,
    },
    inputGroup: {
        gap: 6,
    },
    label: {
        fontSize: 13,
        color: "#A0C0DC",
        fontWeight: "600",
        letterSpacing: 0.3,
    },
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
    passwordRow: {
        position: "relative",
    },
    passwordInput: {
        paddingRight: 50,
    },
    eyeBtn: {
        position: "absolute",
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: "center",
    },
    eyeText: {
        fontSize: 18,
    },
    forgotBtn: {
        alignSelf: "flex-end",
        marginTop: -8,
    },
    forgotText: {
        color: "#4ECDC4",
        fontSize: 13,
        fontWeight: "600",
    },
    loginBtn: {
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
    loginBtnDisabled: {
        opacity: 0.6,
    },
    loginBtnText: {
        color: "#0A1628",
        fontSize: 16,
        fontWeight: "800",
        letterSpacing: 0.5,
    },
    divider: {
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 28,
        gap: 12,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: "#1E3A5F",
    },
    dividerText: {
        color: "#4A637A",
        fontSize: 13,
    },
    registerBtn: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },
    registerBtnText: {
        color: "#5A7EA0",
        fontSize: 15,
    },
    registerBtnHighlight: {
        color: "#4ECDC4",
        fontSize: 15,
        fontWeight: "800",
    },
});

export default LoginScreen;

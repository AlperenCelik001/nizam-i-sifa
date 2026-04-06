/**
 * Nizam-i Sifa — Tema Konfigürasyonu
 * ====================================
 * React Native Paper ve uygulama geneli için renk ve tipografi ayarları.
 * Tıbbi profesyonel görünüm: Koyu mavi + turkuaz + kırmızı alarm.
 */

import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";

// ─── Renk Paleti ─────────────────────────────────────────────────
const Colors = {
    // Ana Renkler
    primary: "#00B4D8",       // Turkuaz — ana marka rengi
    primaryDark: "#0077B6",   // Koyu turkuaz
    primaryLight: "#90E0EF",  // Açık turkuaz

    // Arka Planlar
    background: "#0A1628",    // Koyu lacivert (ana arka plan)
    surface: "#112240",       // Kart yüzeyi
    surfaceVariant: "#1A3056", // Alternatif yüzey
    cardBg: "#162D50",        // Kart arka planı

    // Metin
    textPrimary: "#E6F1FF",   // Ana metin (açık)
    textSecondary: "#8892B0", // İkincil metin (sönük)
    textOnPrimary: "#FFFFFF", // Primary üzerinde metin

    // Alarm Renkleri
    alertCritical: "#FF4757",  // Kırmızı — acil alarm
    alertWarning: "#FFA502",   // Turuncu — takip
    alertInfo: "#00B4D8",      // Turkuaz — bilgi
    alertSuccess: "#2ED573",   // Yeşil — normal

    // Durum Renkleri
    painLow: "#2ED573",        // Ağrı 0-3 (düşük)
    painMedium: "#FFA502",     // Ağrı 4-6 (orta)
    painHigh: "#FF6348",       // Ağrı 7-8 (yüksek)
    painCritical: "#FF4757",   // Ağrı 9-10 (kritik)

    // Diğer
    divider: "#233554",
    disabled: "#495670",
    ripple: "rgba(0, 180, 216, 0.12)",
    overlay: "rgba(10, 22, 40, 0.7)",
};

// ─── Ağrı Seviyesine Göre Renk ───────────────────────────────────
const getPainColor = (level) => {
    if (level <= 3) return Colors.painLow;
    if (level <= 6) return Colors.painMedium;
    if (level <= 8) return Colors.painHigh;
    return Colors.painCritical;
};

// ─── Alarm Seviyesine Göre Renk ───────────────────────────────────
const getAlertColor = (type) => {
    switch (type) {
        case "critical": return Colors.alertCritical;
        case "warning": return Colors.alertWarning;
        case "info": return Colors.alertInfo;
        case "success": return Colors.alertSuccess;
        default: return Colors.alertInfo;
    }
};

// ─── React Native Paper Tema ──────────────────────────────────────
const theme = {
    ...MD3DarkTheme,
    dark: true,
    roundness: 12,
    colors: {
        ...MD3DarkTheme.colors,
        primary: Colors.primary,
        primaryContainer: Colors.primaryDark,
        secondary: Colors.primaryLight,
        background: Colors.background,
        surface: Colors.surface,
        surfaceVariant: Colors.surfaceVariant,
        onSurface: Colors.textPrimary,
        onSurfaceVariant: Colors.textSecondary,
        onPrimary: Colors.textOnPrimary,
        error: Colors.alertCritical,
        outline: Colors.divider,
        elevation: {
            level0: "transparent",
            level1: Colors.surface,
            level2: Colors.surfaceVariant,
            level3: Colors.cardBg,
            level4: "#1E3A5F",
            level5: "#234571",
        },
    },
};

// ─── Spacing ──────────────────────────────────────────────────────
const Spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

export { Colors, theme, Spacing, getPainColor, getAlertColor };

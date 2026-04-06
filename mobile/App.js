/**
 * Nizam-i Sifa — Uygulama Giriş Noktası
 * ========================================
 * - AuthProvider (Firebase Authentication)
 * - SafeAreaProvider
 * - Tab + Stack Navigation
 */

import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/context/AuthContext";
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" backgroundColor="#0A1628" />
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

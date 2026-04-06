/**
 * Nizam-i Sifa — Ana Navigasyon
 * ================================
 * Auth durumuna göre Auth Stack / Main Tab Navigator yönlendirmesi.
 */

import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Auth Ekranları ────────────────────────────────────────────────
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";

// ─── Ana Ekranlar ─────────────────────────────────────────────────
import HomeScreen from "../screens/main/HomeScreen";
import ReportScreen from "../screens/main/ReportScreen";
import DoctorSearchScreen from "../screens/main/DoctorSearchScreen";
import ProfileScreen from "../screens/main/ProfileScreen";
import AppointmentBookingScreen from "../screens/main/AppointmentBookingScreen";
import MedicationDetailsScreen from "../screens/main/MedicationDetailsScreen";
import MedicationListScreen from "../screens/main/MedicationListScreen";
import ReportHistoryScreen from "../screens/main/ReportHistoryScreen";
import AppointmentDetailsScreen from "../screens/main/AppointmentDetailsScreen";
import AppointmentHistoryScreen from "../screens/main/AppointmentHistoryScreen";

// ─── Loadig ───────────────────────────────────────────────────────
import { ActivityIndicator } from "react-native";

const AuthStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

// ─── Tab Bar İkonları ─────────────────────────────────────────────
const TabIcon = ({ icon, label, focused }) => (
    <View style={styles.tabItem}>
        <Text style={[styles.tabIcon, focused && styles.tabIconActive]}>{icon}</Text>
        <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>{label}</Text>
    </View>
);

// ─── Alt Tab Bar ──────────────────────────────────────────────────
const MainTabNavigator = () => {
    const insets = useSafeAreaInsets();

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: [
                    styles.tabBar,
                    { paddingBottom: insets.bottom > 0 ? insets.bottom : 8 },
                ],
                tabBarShowLabel: false,
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarButton: (props) => (
                        <TouchableOpacity {...props} style={styles.tabButton}>
                            <TabIcon
                                icon="🏠"
                                label="Ev"
                                focused={props.accessibilityState?.selected}
                            />
                        </TouchableOpacity>
                    ),
                }}
            />
            <Tab.Screen
                name="Report"
                component={ReportScreen}
                options={{
                    tabBarButton: (props) => (
                        <TouchableOpacity {...props} style={styles.tabButton}>
                            <TabIcon
                                icon="💊"
                                label="Rapor"
                                focused={props.accessibilityState?.selected}
                            />
                        </TouchableOpacity>
                    ),
                }}
            />
            <Tab.Screen
                name="DoctorSearch"
                component={DoctorSearchScreen}
                options={{
                    tabBarButton: (props) => (
                        <TouchableOpacity {...props} style={styles.tabButton}>
                            <TabIcon
                                icon="🧍‍♂️"
                                label="3D Vücut"
                                focused={props.accessibilityState?.selected}
                            />
                        </TouchableOpacity>
                    ),
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    tabBarButton: (props) => (
                        <TouchableOpacity {...props} style={styles.tabButton}>
                            <TabIcon
                                icon="👤"
                                label="Profil"
                                focused={props.accessibilityState?.selected}
                            />
                        </TouchableOpacity>
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

// ─── Auth Stack ────────────────────────────────────────────────────
const AuthNavigator = () => (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Login" component={LoginScreen} />
        <AuthStack.Screen name="Register" component={RegisterScreen} />
        <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </AuthStack.Navigator>
);

// ─── Kök Navigatör ────────────────────────────────────────────────
const AppNavigator = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <RootStack.Navigator screenOptions={{ headerShown: false }}>
                {user ? (
                    <>
                        <RootStack.Screen name="Main" component={MainTabNavigator} />
                        <RootStack.Screen name="AppointmentBooking" component={AppointmentBookingScreen} />
                        <RootStack.Screen name="MedicationDetails" component={MedicationDetailsScreen} />
                        <RootStack.Screen name="MedicationList" component={MedicationListScreen} />
                        <RootStack.Screen name="ReportHistory" component={ReportHistoryScreen} />
                        <RootStack.Screen name="AppointmentDetails" component={AppointmentDetailsScreen} />
                        <RootStack.Screen name="AppointmentHistory" component={AppointmentHistoryScreen} />
                    </>
                ) : (
                    <RootStack.Screen name="Auth" component={AuthNavigator} />
                )}
            </RootStack.Navigator>
        </NavigationContainer>
    );
};

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        backgroundColor: "#0A1628",
        justifyContent: "center",
        alignItems: "center",
    },
    tabBar: {
        backgroundColor: "#0D1F3C",
        borderTopWidth: 0,
        borderTopColor: "transparent",
        elevation: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        height: Platform.OS === "ios" ? 85 : 65,
        paddingTop: 8,
    },
    tabButton: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    tabItem: {
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
    },
    tabIcon: {
        fontSize: 22,
        opacity: 0.5,
    },
    tabIconActive: {
        opacity: 1,
    },
    tabLabel: {
        fontSize: 9,
        color: "#5A7EA0",
        fontWeight: "500",
    },
    tabLabelActive: {
        color: "#4ECDC4",
        fontWeight: "700",
    },
});

export default AppNavigator;

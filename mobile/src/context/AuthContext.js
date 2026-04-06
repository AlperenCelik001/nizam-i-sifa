/**
 * Nizam-i Sifa — Authentication Context
 * ========================================
 * Firebase v9 Compat api çağrıları kullanıldı.
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../config/firebase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Compat api üzerinden Auth dinleyicisi
        const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);
                await loadUserProfile(firebaseUser.uid);
            } else {
                setUser(null);
                setUserProfile(null);
            }
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const loadUserProfile = async (uid) => {
        try {
            const docRef = doc(db, "users", uid);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setUserProfile(docSnap.data());
            }
        } catch (error) {
            console.error("Profil yükleme hatası:", error);
        }
    };

    const register = async ({ email, password, firstName, lastName, birthDate, phone }) => {
        const credential = await auth.createUserWithEmailAndPassword(email, password);
        const uid = credential.user.uid;

        const profile = {
            uid,
            email,
            firstName,
            lastName,
            birthDate: birthDate || null,
            phone: phone || null,
            role: "patient",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            medications: [],
            appointments: [],
            healingScore: 0,
        };

        await setDoc(doc(db, "users", uid), profile);
        setUserProfile(profile);
        return credential;
    };

    const login = async (email, password) => {
        const credential = await auth.signInWithEmailAndPassword(email, password);
        await loadUserProfile(credential.user.uid);
        return credential;
    };

    const logout = async () => {
        await auth.signOut();
        setUser(null);
        setUserProfile(null);
    };

    const resetPassword = async (email) => {
        await auth.sendPasswordResetEmail(email);
    };

    const updateProfile = async (updates) => {
        if (!user) return;
        const docRef = doc(db, "users", user.uid);
        const updated = { ...updates, updatedAt: serverTimestamp() };
        await setDoc(docRef, updated, { merge: true });
        setUserProfile((prev) => ({ ...prev, ...updates }));
    };

    const value = {
        user,
        userProfile,
        loading,
        register,
        login,
        logout,
        resetPassword,
        updateProfile,
        reloadProfile: () => user && loadUserProfile(user.uid),
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
    return ctx;
};

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/apiClient';

const AuthContext = createContext(null);

const DEMO_USERS = {
  GUEST: null,
  CUSTOMER: {
    id: 3,
    name: 'Rahmi Mariati',
    email: 'rahmi@example.com',
    role: 'CUSTOMER',
    phone: '081234567890',
    nik: '1171034508991234',
    sim_number: '99081512345678',
    sim_expiry: '2029-08-15',
    address: 'Jl. Teuku Umar No. 12, Banda Aceh',
  },
  STAFF: {
    id: 2,
    name: 'Petugas Lapangan Staff',
    email: 'staff@crms.ubbg.ac.id',
    role: 'STAFF',
    phone: '08126900222',
    nik: '1171020202950002',
    address: 'Jl. Nyak Adam Kamil, Banda Aceh',
  },
  ADMIN: {
    id: 1,
    name: 'Admin Utama CRMS',
    email: 'admin@crms.ubbg.ac.id',
    role: 'ADMIN',
    phone: '08116800111',
    nik: '1171010101900001',
    address: 'Jl. Tgk. Chik Ditiro No. 1, Banda Aceh',
  },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(DEMO_USERS.GUEST);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [failedLoginAttempts, setFailedLoginAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(null);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setUnreadNotifCount(0);
      return;
    }
    const res = await api.getNotifications(user.role);
    if (res.success && res.meta) {
      setUnreadNotifCount(res.meta.unread_count);
    }
  }, [user]);

  // FR-NTF-02: Auto-refresh notifikasi setiap 60 detik
  useEffect(() => {
    refreshNotifications();
    if (!user) return undefined;

    const intervalId = setInterval(() => {
      refreshNotifications();
    }, 60000);

    return () => clearInterval(intervalId);
  }, [user, refreshNotifications]);

  // FR-AUTH-02: Login dengan proteksi 5x gagal -> kunci 15 menit
  const login = (email, password) => {
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const minsLeft = Math.ceil((lockoutUntil - Date.now()) / 60000);
      return { success: false, message: `Akun terkunci sementara. Coba lagi dalam ${minsLeft} menit.` };
    }

    const found = Object.values(DEMO_USERS).find((u) => u && u.email === email);
    if (!found || password.length < 8) {
      const nextFails = failedLoginAttempts + 1;
      setFailedLoginAttempts(nextFails);
      if (nextFails >= 5) {
        setLockoutUntil(Date.now() + 15 * 60 * 1000);
        return { success: false, message: 'Terlalu banyak percobaan gagal (5x). Login dikunci selama 15 menit.' };
      }
      return { success: false, message: 'Email atau password tidak sesuai.' };
    }

    setFailedLoginAttempts(0);
    setLockoutUntil(null);
    setUser(found);
    return { success: true, user: found };
  };

  const logout = () => {
    setUser(null);
    setUnreadNotifCount(0);
  };

  const switchDemoRole = (roleKey) => {
    setUser(DEMO_USERS[roleKey] || null);
  };

  const updateProfileLocal = (updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'GUEST',
        unreadNotifCount,
        refreshNotifications,
        login,
        logout,
        switchDemoRole,
        updateProfileLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../config/api';
import { UserProfile } from '../types';

interface AuthContextData {
  profile: UserProfile | null;
  token: string | null;
  loading: boolean;
  setAuth: (token: string, profile: UserProfile) => Promise<void>;
  clearAuth: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFromStorage();
  }, []);

  const loadFromStorage = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('@rebocar:token');
      const storedUser = await AsyncStorage.getItem('@rebocar:user');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setProfile(JSON.parse(storedUser));
        // Valida o token buscando o perfil atualizado
        try {
          const res = await api.get('/api/users/me', {
            headers: { Authorization: `Bearer ${storedToken}` },
          });
          setProfile(mapUser(res.data));
          await AsyncStorage.setItem('@rebocar:user', JSON.stringify(mapUser(res.data)));
        } catch {
          // Token expirado → limpa
          await clearAuth();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const setAuth = async (newToken: string, newProfile: UserProfile) => {
    await AsyncStorage.setItem('@rebocar:token', newToken);
    await AsyncStorage.setItem('@rebocar:user', JSON.stringify(newProfile));
    setToken(newToken);
    setProfile(newProfile);
  };

  const clearAuth = async () => {
    await AsyncStorage.multiRemove(['@rebocar:token', '@rebocar:user']);
    setToken(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    try {
      const res = await api.get('/api/users/me');
      const updated = mapUser(res.data);
      setProfile(updated);
      await AsyncStorage.setItem('@rebocar:user', JSON.stringify(updated));
    } catch {
      // silent
    }
  };

  return (
    <AuthContext.Provider value={{ profile, token, loading, setAuth, clearAuth, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function mapUser(data: any): UserProfile {
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    cnh: data.cnh,
    vehicleModel: data.vehicle_model,
    vehiclePlate: data.vehicle_plate,
    status: data.status,
    location: data.location,
    rating: data.rating,
    totalRatings: data.total_ratings,
    totalServices: data.total_services,
    earnings: data.earnings,
    createdAt: data.created_at,
  };
}

export function useAuth() {
  return useContext(AuthContext);
}

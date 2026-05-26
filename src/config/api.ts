/**
 * CONFIGURAÇÃO DA API
 *
 * Durante desenvolvimento:
 * - Emulador Android: use http://10.0.2.2:3000
 * - Expo Go em celular físico: use o IP da sua máquina, ex: http://192.168.1.100:3000
 *   (veja o IP com `ipconfig` no Windows ou `ifconfig` no Mac/Linux)
 * - iOS Simulator: use http://localhost:3000
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export const BASE_URL = 'http://192.168.16.135:3000'; // mude para seu IP se usar celular físico

export const api = axios.create({ baseURL: BASE_URL });

// Injeta token JWT em todas as requisições autenticadas
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('@rebocar:token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

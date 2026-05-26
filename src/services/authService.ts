import { api } from '../config/api';

export interface RegisterClientData {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface RegisterDriverData extends RegisterClientData {
  cnh: string;
  vehicleModel: string;
  vehiclePlate: string;
}

export async function registerClient(data: RegisterClientData) {
  const res = await api.post('/api/auth/register', {
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: data.password,
    role: 'client',
  });
  return res.data; // { token, user }
}

export async function registerDriver(data: RegisterDriverData) {
  const res = await api.post('/api/auth/register', {
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: data.password,
    role: 'driver',
    cnh: data.cnh,
    vehicleModel: data.vehicleModel,
    vehiclePlate: data.vehiclePlate,
  });
  return res.data; // { token, user }
}

export async function login(email: string, password: string) {
  const res = await api.post('/api/auth/login', { email, password });
  return res.data; // { token, user }
}

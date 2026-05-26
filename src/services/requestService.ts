import { api, BASE_URL } from '../config/api';
import { getSocket } from '../config/socket';
import { ServiceRequest, GeoLocation } from '../types';

// ─── Criação ────────────────────────────────────────────────────────────────

export interface CreateRequestData {
  clientLocation: GeoLocation;
  clientAddress?: string;
  destinationAddress?: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  problemDescription?: string;
  serviceType?: string;
  vehiclePhotoUri?: string;
}

export async function createRequest(data: CreateRequestData): Promise<string> {
  const form = new FormData();
  form.append('clientLocation', JSON.stringify(data.clientLocation));
  if (data.clientAddress) form.append('clientAddress', data.clientAddress);
  if (data.destinationAddress) form.append('destinationAddress', data.destinationAddress);
  if (data.vehicleModel) form.append('vehicleModel', data.vehicleModel);
  if (data.vehiclePlate) form.append('vehiclePlate', data.vehiclePlate);
  if (data.problemDescription) form.append('problemDescription', data.problemDescription);
  if (data.serviceType) form.append('serviceType', data.serviceType);
  if (data.vehiclePhotoUri) {
    form.append('vehiclePhoto', {
      uri: data.vehiclePhotoUri,
      name: 'vehicle.jpg',
      type: 'image/jpeg',
    } as any);
  }

  const res = await api.post('/api/requests', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.id;
}

// ─── Aceitar / Recusar ───────────────────────────────────────────────────────

export async function acceptRequest(
  requestId: string,
  location: GeoLocation
): Promise<void> {
  await api.patch(`/api/requests/${requestId}/accept`, {
    latitude: location.latitude,
    longitude: location.longitude,
  });
}

export async function updateRequestStatus(
  requestId: string,
  status: 'on_way' | 'arrived' | 'cancelled'
): Promise<void> {
  await api.patch(`/api/requests/${requestId}/status`, { status });
}

export async function cancelRequest(requestId: string): Promise<void> {
  await api.patch(`/api/requests/${requestId}/status`, { status: 'cancelled' });
}

// ─── Finalizar ───────────────────────────────────────────────────────────────

export async function completeRequest(
  requestId: string,
  completionPhotoUri?: string,
  value?: number
): Promise<void> {
  const form = new FormData();
  if (value != null) form.append('estimatedValue', String(value));
  if (completionPhotoUri) {
    form.append('completionPhoto', {
      uri: completionPhotoUri,
      name: 'completion.jpg',
      type: 'image/jpeg',
    } as any);
  }
  await api.patch(`/api/requests/${requestId}/complete`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

// ─── Avaliação ───────────────────────────────────────────────────────────────

export async function submitRating(
  requestId: string,
  rating: number,
  comment: string,
  tags: string[]
): Promise<void> {
  await api.post(`/api/requests/${requestId}/rating`, { rating, comment, tags });
}

// ─── Localização do guincheiro ────────────────────────────────────────────────

export async function updateRequestDriverLocation(
  requestId: string,
  location: GeoLocation
): Promise<void> {
  await api.patch(`/api/requests/${requestId}/driver-location`, {
    latitude: location.latitude,
    longitude: location.longitude,
  });
}

// ─── Leitura simples ─────────────────────────────────────────────────────────

export async function getRequest(requestId: string): Promise<ServiceRequest> {
  const res = await api.get(`/api/requests/${requestId}`);
  return res.data;
}

export async function getActiveRequest(): Promise<ServiceRequest | null> {
  const res = await api.get('/api/requests/active');
  return res.data;
}

export async function getWaitingRequests(): Promise<ServiceRequest[]> {
  const res = await api.get('/api/requests/waiting');
  return res.data;
}

export async function getHistory(): Promise<ServiceRequest[]> {
  const res = await api.get('/api/requests/history');
  return res.data;
}

// ─── Tempo real (Socket.io) ───────────────────────────────────────────────────

export function listenToRequest(
  requestId: string,
  onUpdate: (request: ServiceRequest) => void
): () => void {
  const socket = getSocket();
  socket.emit('join-request', requestId);
  socket.on('request-updated', onUpdate);
  socket.on('driver-location', (location: GeoLocation) => {
    // Atualiza apenas a localização dentro da solicitação atual
    socket.emit('_get-current-request', requestId); // handled below via polling
  });
  return () => {
    socket.off('request-updated', onUpdate);
  };
}

export function listenToNewRequests(
  onNewRequest: (request: ServiceRequest) => void
): () => void {
  const socket = getSocket();
  socket.on('new-request', onNewRequest);
  return () => {
    socket.off('new-request', onNewRequest);
  };
}

export function listenToDriverLocation(
  onLocation: (location: GeoLocation) => void
): () => void {
  const socket = getSocket();
  socket.on('driver-location', onLocation);
  return () => {
    socket.off('driver-location', onLocation);
  };
}

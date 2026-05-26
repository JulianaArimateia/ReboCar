import * as Location from 'expo-location';
import { api } from '../config/api';
import { GeoLocation } from '../types';

export function calculateDistance(loc1: GeoLocation, loc2: GeoLocation): number {
  const R = 6371;
  const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
  const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((loc1.latitude * Math.PI) / 180) *
      Math.cos((loc2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLocation(): Promise<GeoLocation> {
  const loc = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
}

export async function updateDriverLocation(location: GeoLocation): Promise<void> {
  await api.patch('/api/users/me/location', {
    latitude: location.latitude,
    longitude: location.longitude,
  });
}

export async function updateDriverStatus(status: 'available' | 'busy' | 'offline'): Promise<void> {
  await api.patch('/api/users/me/status', { status });
}

export function startLocationTracking(
  onLocation: (location: GeoLocation) => void
): () => void {
  let subscription: Location.LocationSubscription | null = null;

  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
    (loc: Location.LocationObject) => {
      onLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
    }
  ).then((sub: Location.LocationSubscription) => {
    subscription = sub;
  });

  return () => subscription?.remove();
}

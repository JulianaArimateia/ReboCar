import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import {
  startLocationTracking,
  updateDriverLocation,
} from '../../services/locationService';
import { listenToRequest, updateRequestStatus, updateRequestDriverLocation } from '../../services/requestService';
import { DriverStackParamList, GeoLocation, ServiceRequest } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<DriverStackParamList>;
type Route = RouteProp<DriverStackParamList, 'Navigation'>;

export default function NavigationScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { requestId } = route.params;
  const mapRef = useRef<MapView>(null);
  const stopTracking = useRef<(() => void) | null>(null);
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [myLocation, setMyLocation] = useState<GeoLocation | null>(null);

  useEffect(() => {
    const unsubscribe = listenToRequest(requestId, (req) => {
      setRequest(req);
      if (req.status === 'completed') {
        navigation.replace('Completion', { requestId });
      }
    });

    stopTracking.current = startLocationTracking((loc) => {
      setMyLocation(loc);
      updateDriverLocation(loc).catch(() => {});
      updateRequestDriverLocation(requestId, loc).catch(() => {});
    });

    return () => {
      unsubscribe();
      stopTracking.current?.();
    };
  }, [requestId]);

  useEffect(() => {
    if (myLocation && request?.clientLocation) {
      mapRef.current?.fitToCoordinates([myLocation, request.clientLocation], {
        edgePadding: { top: 100, right: 40, bottom: 200, left: 40 },
        animated: true,
      });
    }
  }, [myLocation, request]);

  const markArrived = async () => {
    await updateRequestStatus(requestId, 'arrived');
  };

  const openExternalNav = () => {
    if (!request?.clientLocation) return;
    const { latitude, longitude } = request.clientLocation;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
    Linking.openURL(url);
  };

  const callClient = () => {
    if (request?.clientPhone) {
      Linking.openURL(`tel:${request.clientPhone}`);
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={
          request?.clientLocation
            ? {
                latitude: request.clientLocation.latitude,
                longitude: request.clientLocation.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }
            : undefined
        }
      >
        {request?.clientLocation && (
          <Marker coordinate={request.clientLocation} title="Cliente" pinColor={COLORS.primary} />
        )}
        {myLocation && request?.clientLocation && (
          <Polyline
            coordinates={[myLocation, request.clientLocation]}
            strokeColor={COLORS.primary}
            strokeWidth={4}
            lineDashPattern={[12, 6]}
          />
        )}
      </MapView>

      <View style={styles.directionHeader}>
        <Ionicons name="arrow-forward-circle" size={28} color={COLORS.white} />
        <View>
          <Text style={styles.directionTitle}>Em direção ao cliente</Text>
          <Text style={styles.directionSubtitle}>{request?.clientAddress || 'Destino definido'}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        {request && (
          <>
            <View style={styles.clientRow}>
              <View style={styles.clientAvatar}>
                <Ionicons name="person" size={22} color={COLORS.white} />
              </View>
              <View style={styles.clientInfo}>
                <Text style={styles.clientName}>{request.clientName}</Text>
                <Text style={styles.clientVehicle}>
                  {request.vehicleModel}
                  {request.vehiclePlate ? ` · ${request.vehiclePlate}` : ''}
                </Text>
              </View>
              <TouchableOpacity style={styles.callBtn} onPress={callClient}>
                <Ionicons name="call" size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Ionicons name="time-outline" size={16} color={COLORS.grayDark} />
                <Text style={styles.statLabel}>TEMPO</Text>
                <Text style={styles.statValue}>~10 min</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Ionicons name="navigate-outline" size={16} color={COLORS.grayDark} />
                <Text style={styles.statLabel}>DISTÂNCIA</Text>
                <Text style={styles.statValue}>~3 km</Text>
              </View>
            </View>

            <Text style={styles.destinationLabel}>DESTINO</Text>
            <Text style={styles.destinationText}>
              {request.clientAddress || 'Localização do cliente'}
            </Text>

            <View style={styles.actionBtns}>
              <TouchableOpacity style={styles.navBtn} onPress={openExternalNav}>
                <Ionicons name="navigate" size={18} color={COLORS.white} />
                <Text style={styles.navBtnText}>Iniciar Navegação</Text>
              </TouchableOpacity>
              {request.status !== 'arrived' && (
                <TouchableOpacity style={styles.arrivedBtn} onPress={markArrived}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                  <Text style={styles.arrivedBtnText}>Cheguei ao Local</Text>
                </TouchableOpacity>
              )}
            </View>

            {request.status === 'arrived' && (
              <TouchableOpacity
                style={styles.completeBtn}
                onPress={() => navigation.navigate('Completion', { requestId })}
              >
                <Ionicons name="flag" size={18} color={COLORS.white} />
                <Text style={styles.completeBtnText}>Finalizar Atendimento</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  directionHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.secondary,
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  directionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.white },
  directionSubtitle: { fontSize: 12, color: COLORS.white, opacity: 0.8, marginTop: 2 },
  infoCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    backgroundColor: COLORS.gray,
    borderRadius: 14,
    padding: 12,
  },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientInfo: { flex: 1 },
  clientName: { fontWeight: 'bold', color: COLORS.text, fontSize: 15 },
  clientVehicle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.gray,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statDivider: { width: 1, backgroundColor: COLORS.grayMedium },
  statLabel: { fontSize: 10, color: COLORS.grayDark, fontWeight: '600', letterSpacing: 0.3 },
  statValue: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  destinationLabel: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 4, letterSpacing: 0.5 },
  destinationText: { fontSize: 14, color: COLORS.text, fontWeight: '500', marginBottom: 16 },
  actionBtns: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  navBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  arrivedBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  arrivedBtnText: { color: COLORS.success, fontWeight: 'bold', fontSize: 14 },
  completeBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  completeBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});

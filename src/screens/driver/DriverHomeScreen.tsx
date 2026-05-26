import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, Switch, Modal, ActivityIndicator,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import {
  requestLocationPermission, getCurrentLocation, startLocationTracking,
  updateDriverLocation, updateDriverStatus,
} from '../../services/locationService';
import { listenToNewRequests, getActiveRequest, getWaitingRequests } from '../../services/requestService';
import { DriverStackParamList, GeoLocation, ServiceRequest } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<DriverStackParamList>;

export default function DriverHomeScreen() {
  const navigation = useNavigation<Nav>();
  const { profile, clearAuth } = useAuth();
  const mapRef = useRef<MapView>(null);
  const stopTracking = useRef<(() => void) | null>(null);
  const stopListening = useRef<(() => void) | null>(null);

  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<ServiceRequest | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingMap, setLoadingMap] = useState(true);
  const [togglingStatus, setTogglingStatus] = useState(false);

  useEffect(() => {
    initLocation();
    return () => { stopTracking.current?.(); stopListening.current?.(); };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      checkActiveService();
    }, [])
  );

  const checkActiveService = async () => {
    try {
      const active = await getActiveRequest();
      if (active) navigation.navigate('Navigation', { requestId: active.id });
    } catch {
      // silent
    }
  };

  const initLocation = async () => {
    const granted = await requestLocationPermission();
    if (!granted) {
      Alert.alert('Permissão negada', 'Precisamos da sua localização para receber chamados.');
      return;
    }
    const loc = await getCurrentLocation();
    setLocation(loc);
    setLoadingMap(false);
    mapRef.current?.animateToRegion({ ...loc, latitudeDelta: 0.05, longitudeDelta: 0.05 }, 800);
  };

  const toggleOnlineStatus = async (value: boolean) => {
    if (!location) return;
    setTogglingStatus(true);
    try {
      await updateDriverStatus(value ? 'available' : 'offline');
      await updateDriverLocation(location);
      setIsOnline(value);

      if (value) {
        stopTracking.current = startLocationTracking((loc) => {
          setLocation(loc);
          updateDriverLocation(loc).catch(() => {});
        });
        stopListening.current = listenToNewRequests((req) => {
          if (!showModal) {
            setPendingRequest(req);
            setShowModal(true);
          }
        });
        // Verifica solicitações já existentes
        getWaitingRequests().then((reqs) => {
          if (reqs.length > 0 && !showModal) {
            setPendingRequest(reqs[0]);
            setShowModal(true);
          }
        }).catch(() => {});
      } else {
        stopTracking.current?.();
        stopListening.current?.();
        stopTracking.current = null;
        stopListening.current = null;
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível alterar o status. Verifique se o servidor está rodando.');
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleAcceptFromModal = () => {
    setShowModal(false);
    if (pendingRequest) navigation.navigate('ServiceRequest', { requestId: pendingRequest.id });
  };

  return (
    <View style={styles.container}>
      {loadingMap && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}

      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          latitude: location?.latitude ?? -5.7945,
          longitude: location?.longitude ?? -35.211,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      />

      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.driverAvatar}>
              <Ionicons name="person" size={18} color={COLORS.white} />
            </View>
            <View>
              <Text style={styles.appName}>REBOCAR DRIVER</Text>
              <Text style={styles.driverName}>{profile?.name?.split(' ')[0]}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={[styles.onlineDot, { backgroundColor: isOnline ? COLORS.success : COLORS.grayDark }]} />
            <Text style={[styles.onlineText, { color: isOnline ? COLORS.success : COLORS.grayDark }]}>
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </Text>
            <TouchableOpacity
              onPress={() => Alert.alert('Sair', 'Deseja sair?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sair', onPress: clearAuth, style: 'destructive' },
              ])}
              style={styles.logoutBtn}
            >
              <Ionicons name="log-out-outline" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.statusCard}>
        <View style={styles.statusLeft}>
          <Ionicons
            name={isOnline ? 'radio-button-on' : 'radio-button-off'}
            size={20}
            color={isOnline ? COLORS.success : COLORS.grayDark}
          />
          <View>
            <Text style={styles.statusTitle}>{isOnline ? 'Disponível' : 'Offline'}</Text>
            <Text style={styles.statusSubtitle}>
              {isOnline ? 'Recebendo solicitações' : 'Ative para receber chamados'}
            </Text>
          </View>
        </View>
        {togglingStatus
          ? <ActivityIndicator size="small" color={COLORS.primary} />
          : <Switch value={isOnline} onValueChange={toggleOnlineStatus} trackColor={{ false: COLORS.grayMedium, true: COLORS.success }} thumbColor={COLORS.white} disabled={!location} />}
      </View>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.newRequestBadge}>
                <Text style={styles.newRequestBadgeText}>NOVA SOLICITAÇÃO</Text>
              </View>
              <Text style={styles.modalValue}>
                R$ {pendingRequest?.estimatedValue?.toFixed(2) ?? '---'}
              </Text>
              <Text style={styles.modalValueLabel}>Estimativa</Text>
            </View>
            <Text style={styles.modalServiceType}>{pendingRequest?.serviceType ?? 'Guincho'}</Text>
            <View style={styles.modalDetails}>
              <View style={styles.modalDetailRow}>
                <Ionicons name="person-outline" size={16} color={COLORS.grayDark} />
                <Text style={styles.modalDetailText}>Cliente: {pendingRequest?.clientName}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Ionicons name="car-outline" size={16} color={COLORS.grayDark} />
                <Text style={styles.modalDetailText}>
                  {pendingRequest?.vehicleModel}{pendingRequest?.vehiclePlate ? ` · ${pendingRequest.vehiclePlate}` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.declineBtn} onPress={() => { setShowModal(false); setPendingRequest(null); }}>
                <Text style={styles.declineBtnText}>Recusar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.acceptBtn} onPress={handleAcceptFromModal}>
                <Text style={styles.acceptBtnText}>Ver Detalhes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  headerContainer: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 52, paddingHorizontal: 16 },
  header: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  driverAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' },
  appName: { fontSize: 10, fontWeight: '700', color: COLORS.grayDark, letterSpacing: 0.5 },
  driverName: { fontSize: 15, fontWeight: 'bold', color: COLORS.text },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 12, fontWeight: '700' },
  logoutBtn: { padding: 4, marginLeft: 4 },
  statusCard: { position: 'absolute', bottom: 40, left: 16, right: 16, backgroundColor: COLORS.white, borderRadius: 18, padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 8 },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusTitle: { fontWeight: 'bold', color: COLORS.text, fontSize: 16 },
  statusSubtitle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHeader: { alignItems: 'center', marginBottom: 16 },
  newRequestBadge: { backgroundColor: COLORS.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 },
  newRequestBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  modalValue: { fontSize: 28, fontWeight: 'bold', color: COLORS.text },
  modalValueLabel: { fontSize: 12, color: COLORS.textLight },
  modalServiceType: { fontSize: 20, fontWeight: 'bold', color: COLORS.text, textAlign: 'center', marginBottom: 16 },
  modalDetails: { gap: 10, marginBottom: 20 },
  modalDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalDetailText: { fontSize: 14, color: COLORS.textLight, flex: 1 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  declineBtn: { flex: 1, borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 12, padding: 14, alignItems: 'center' },
  declineBtnText: { color: COLORS.danger, fontWeight: '600', fontSize: 15 },
  acceptBtn: { flex: 2, backgroundColor: COLORS.primary, borderRadius: 12, padding: 14, alignItems: 'center' },
  acceptBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});

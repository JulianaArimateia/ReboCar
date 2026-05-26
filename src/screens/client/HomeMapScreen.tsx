import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { requestLocationPermission, getCurrentLocation } from '../../services/locationService';
import { getActiveRequest } from '../../services/requestService';
import { ClientStackParamList, GeoLocation } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<ClientStackParamList>;

export default function HomeMapScreen() {
  const navigation = useNavigation<Nav>();
  const { profile, clearAuth } = useAuth();
  const mapRef = useRef<MapView>(null);
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [loadingMap, setLoadingMap] = useState(true);

  const initLocation = async () => {
    const granted = await requestLocationPermission();
    if (!granted) {
      Alert.alert('Permissão negada', 'Precisamos da sua localização para encontrar guinchos próximos.');
      return;
    }
    const loc = await getCurrentLocation();
    setLocation(loc);
    setLoadingMap(false);
    mapRef.current?.animateToRegion({ ...loc, latitudeDelta: 0.015, longitudeDelta: 0.015 }, 1000);
  };

  const checkActiveRequest = async () => {
    try {
      const req = await getActiveRequest();
      if (!req) return;
      if (req.status === 'completed') {
        navigation.navigate('Rating', {
          requestId: req.id,
          driverName: req.driverName ?? '',
          driverVehiclePlate: req.driverVehiclePlate ?? '',
        });
      } else {
        navigation.navigate('Tracking', { requestId: req.id });
      }
    } catch {
      // silent — servidor pode não estar disponível ainda
    }
  };

  useEffect(() => { initLocation(); }, []);

  useFocusEffect(
    React.useCallback(() => { checkActiveRequest(); }, [])
  );

  return (
    <View style={styles.container}>
      {loadingMap && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Obtendo localização...</Text>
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
          <View>
            <Text style={styles.greeting}>ReboCar</Text>
            <Text style={styles.userName}>Olá, {profile?.name?.split(' ')[0]} 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() =>
              Alert.alert('Sair', 'Deseja sair da conta?', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Sair', onPress: clearAuth, style: 'destructive' },
              ])
            }
          >
            <Ionicons name="log-out-outline" size={22} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={styles.myLocationBtn}
        onPress={() => {
          if (location) {
            mapRef.current?.animateToRegion({ ...location, latitudeDelta: 0.015, longitudeDelta: 0.015 }, 500);
          }
        }}
      >
        <Ionicons name="locate" size={24} color={COLORS.primary} />
      </TouchableOpacity>

      <View style={styles.bottomPanel}>
        <View style={styles.originRow}>
          <Ionicons name="radio-button-on" size={18} color={COLORS.primary} />
          <Text style={styles.originText} numberOfLines={1}>Sua localização atual</Text>
        </View>
        <View style={styles.dividerLine} />
        <TouchableOpacity style={styles.destinationRow}>
          <Ionicons name="location-outline" size={18} color={COLORS.grayDark} />
          <Text style={styles.destinationText}>Para onde vamos levar o veículo?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.requestBtn}
          onPress={() => navigation.navigate('RequestService')}
          disabled={!location}
        >
          <Ionicons name="car-sport-outline" size={20} color={COLORS.white} />
          <Text style={styles.requestBtnText}>Solicitar Guincho</Text>
        </TouchableOpacity>
        <Text style={styles.etaText}>Estimativa de chegada: 12 - 18 min</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14 },
  headerContainer: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 52, paddingHorizontal: 16 },
  header: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  greeting: { fontSize: 12, color: COLORS.grayDark, fontWeight: '600' },
  userName: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  logoutBtn: { padding: 4 },
  myLocationBtn: { position: 'absolute', right: 16, bottom: 260, backgroundColor: COLORS.white, borderRadius: 28, width: 48, height: 48, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 4 },
  bottomPanel: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 36, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 10 },
  originRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  originText: { flex: 1, fontSize: 14, color: COLORS.text, fontWeight: '500' },
  dividerLine: { height: 1, backgroundColor: COLORS.grayMedium, marginVertical: 4, marginLeft: 9 },
  destinationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, marginBottom: 16 },
  destinationText: { flex: 1, fontSize: 14, color: COLORS.grayDark },
  requestBtn: { backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 8 },
  requestBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  etaText: { textAlign: 'center', color: COLORS.textLight, fontSize: 12 },
});

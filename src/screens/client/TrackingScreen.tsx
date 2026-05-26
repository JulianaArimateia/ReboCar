import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Linking,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import {
  listenToRequest, listenToDriverLocation, cancelRequest, getRequest,
} from '../../services/requestService';
import { ClientStackParamList, GeoLocation, RequestStatus, ServiceRequest } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<ClientStackParamList>;
type Route = RouteProp<ClientStackParamList, 'Tracking'>;

const STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: 'Aguardando guincheiro...',
  accepted: 'Chamado Aceito',
  on_way: 'A Caminho',
  arrived: 'Chegou ao Local',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};
const STATUS_COLORS: Record<RequestStatus, string> = {
  waiting: COLORS.warning, accepted: COLORS.info, on_way: COLORS.primary,
  arrived: COLORS.success, completed: COLORS.success, cancelled: COLORS.danger,
};

export default function TrackingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { requestId } = route.params;
  const mapRef = useRef<MapView>(null);
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [driverLoc, setDriverLoc] = useState<GeoLocation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Carrega dados iniciais
    getRequest(requestId).then((req) => { setRequest(req); setLoading(false); });

    // Escuta atualizações de status
    const stopStatus = listenToRequest(requestId, (req) => {
      setRequest(req);
      if (req.status === 'completed') {
        navigation.replace('Rating', {
          requestId: req.id,
          driverName: req.driverName ?? '',
          driverVehiclePlate: req.driverVehiclePlate ?? '',
        });
      }
      if (req.status === 'cancelled') {
        Alert.alert('Cancelado', 'O atendimento foi cancelado.');
        navigation.goBack();
      }
    });

    // Escuta localização do guincheiro em tempo real
    const stopLocation = listenToDriverLocation((loc) => {
      setDriverLoc(loc);
      if (request?.clientLocation) {
        mapRef.current?.fitToCoordinates([loc, request.clientLocation], {
          edgePadding: { top: 80, right: 40, bottom: 300, left: 40 },
          animated: true,
        });
      }
    });

    // Polling leve para atualizar status quando o socket não disparar
    const poll = setInterval(() => {
      getRequest(requestId).then((req) => {
        setRequest(req);
        if (req.driverLocation) setDriverLoc(req.driverLocation);
      }).catch(() => {});
    }, 8000);

    return () => { stopStatus(); stopLocation(); clearInterval(poll); };
  }, [requestId]);

  const handleCancel = () => {
    if (request?.status !== 'waiting') {
      Alert.alert('Cancelamento', 'Só é possível cancelar enquanto aguarda.');
      return;
    }
    Alert.alert('Cancelar', 'Deseja cancelar o chamado?', [
      { text: 'Não', style: 'cancel' },
      { text: 'Cancelar chamado', style: 'destructive', onPress: () => cancelRequest(requestId).then(() => navigation.goBack()) },
    ]);
  };

  if (loading || !request) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        showsUserLocation
        initialRegion={{ ...request.clientLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      >
        <Marker coordinate={request.clientLocation} title="Sua localização" pinColor={COLORS.primary} />
        {driverLoc && (
          <>
            <Marker coordinate={driverLoc} title={request.driverName ?? 'Guincheiro'}>
              <View style={styles.truckMarker}><Ionicons name="car-sport" size={22} color={COLORS.white} /></View>
            </Marker>
            <Polyline coordinates={[driverLoc, request.clientLocation]} strokeColor={COLORS.primary} strokeWidth={3} lineDashPattern={[10, 5]} />
          </>
        )}
      </MapView>

      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[request.status] }]} />
          <Text style={styles.headerStatus}>{STATUS_LABELS[request.status]}</Text>
        </View>
      </View>

      <View style={styles.bottomPanel}>
        {request.status === 'waiting' ? (
          <View style={styles.waitingBox}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.waitingTitle}>Localizando guinchos próximos...</Text>
            <Text style={styles.waitingSubtitle}>Estamos conectando você com o profissional mais perto da sua localização.</Text>
            <View style={styles.secureNote}>
              <Ionicons name="lock-closed-outline" size={14} color={COLORS.textLight} />
              <Text style={styles.secureText}>Sua localização está criptografada e segura.</Text>
            </View>
          </View>
        ) : (
          <>
            {request.driverName && (
              <View style={styles.driverCard}>
                <View style={styles.driverAvatar}><Ionicons name="person" size={28} color={COLORS.white} /></View>
                <View style={styles.driverInfo}>
                  <Text style={styles.driverName}>{request.driverName}</Text>
                  <Text style={styles.driverVehicle}>{request.driverVehicleModel} · {request.driverVehiclePlate}</Text>
                </View>
                <TouchableOpacity style={styles.callBtn} onPress={() => request.driverPhone && Linking.openURL(`tel:${request.driverPhone}`)}>
                  <Ionicons name="call" size={20} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            )}
            <View style={styles.statusTimeline}>
              {(['accepted', 'on_way', 'arrived'] as RequestStatus[]).map((s) => {
                const order = ['accepted', 'on_way', 'arrived', 'completed'];
                const done = order.indexOf(request.status) >= order.indexOf(s);
                return (
                  <View key={s} style={styles.timelineItem}>
                    <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={done ? COLORS.success : COLORS.grayMedium} />
                    <Text style={[styles.timelineText, done && styles.timelineTextDone]}>{STATUS_LABELS[s]}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {(request.status === 'waiting' || request.status === 'accepted') && (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelBtnText}>× Cancelar Busca</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { ...StyleSheet.absoluteFillObject },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerContainer: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 52, paddingHorizontal: 16 },
  header: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  headerStatus: { fontWeight: '600', color: COLORS.text, fontSize: 15 },
  bottomPanel: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 36, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 10 },
  waitingBox: { alignItems: 'center', paddingVertical: 8 },
  waitingTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.text, marginTop: 12 },
  waitingSubtitle: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  secureNote: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 12 },
  secureText: { fontSize: 12, color: COLORS.textLight },
  driverCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.gray, borderRadius: 14, padding: 14, marginBottom: 16, gap: 12 },
  driverAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' },
  driverInfo: { flex: 1 },
  driverName: { fontWeight: 'bold', color: COLORS.text, fontSize: 15 },
  driverVehicle: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  callBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.success, justifyContent: 'center', alignItems: 'center' },
  statusTimeline: { gap: 12, marginBottom: 16 },
  timelineItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timelineText: { fontSize: 14, color: COLORS.grayDark },
  timelineTextDone: { color: COLORS.text, fontWeight: '600' },
  cancelBtn: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 12, padding: 14, alignItems: 'center' },
  cancelBtnText: { color: COLORS.danger, fontWeight: '600', fontSize: 14 },
  truckMarker: { backgroundColor: COLORS.secondary, borderRadius: 20, padding: 6 },
});

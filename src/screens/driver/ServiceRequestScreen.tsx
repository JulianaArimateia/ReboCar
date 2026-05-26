import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentLocation } from '../../services/locationService';
import { getRequest, acceptRequest } from '../../services/requestService';
import { DriverStackParamList, ServiceRequest } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<DriverStackParamList>;
type Route = RouteProp<DriverStackParamList, 'ServiceRequest'>;

export default function ServiceRequestScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { requestId } = route.params;
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    loadRequest();
  }, [requestId]);

  const loadRequest = async () => {
    try {
      const req = await getRequest(requestId);
      if (req.status !== 'waiting') {
        Alert.alert('Indisponível', 'Esta solicitação já foi aceita por outro guincheiro.');
        navigation.goBack();
        return;
      }
      setRequest(req);
    } catch {
      Alert.alert('Erro', 'Não foi possível carregar a solicitação.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!request) return;
    setAccepting(true);
    try {
      const location = await getCurrentLocation();
      await acceptRequest(requestId, location);
      navigation.replace('Navigation', { requestId });
    } catch {
      Alert.alert('Erro', 'Não foi possível aceitar a solicitação.');
    } finally {
      setAccepting(false);
    }
  };

  const handleDecline = () => {
    navigation.goBack();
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
      <View style={styles.header}>
        <TouchableOpacity onPress={handleDecline} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>EM ANDAMENTO</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>Detalhes do Serviço</Text>
        <Text style={styles.serviceType}>{request.serviceType ?? 'Guincho'}</Text>

        <View style={styles.clientCard}>
          <View style={styles.clientAvatar}>
            <Ionicons name="person" size={24} color={COLORS.white} />
          </View>
          <View style={styles.clientInfo}>
            <Text style={styles.clientName}>{request.clientName}</Text>
            <Text style={styles.clientPhone}>{request.clientPhone}</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoCardTitle}>Informações do Veículo</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>MODELO</Text>
            <Text style={styles.infoValue}>{request.vehicleModel || '--'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>PLACA</Text>
            <View style={styles.plateBadge}>
              <Text style={styles.plateText}>{request.vehiclePlate || '--'}</Text>
            </View>
          </View>
          {request.problemDescription ? (
            <View style={styles.problemBox}>
              <Text style={styles.infoLabel}>DESCRIÇÃO DO PROBLEMA</Text>
              <Text style={styles.problemText}>{request.problemDescription}</Text>
            </View>
          ) : null}
        </View>

        {request.vehiclePhoto && (
          <View style={styles.photosCard}>
            <Text style={styles.infoCardTitle}>
              Fotos do Local <Text style={styles.photoCount}>1 FOTO</Text>
            </Text>
            <Image source={{ uri: request.vehiclePhoto }} style={styles.vehiclePhoto} />
          </View>
        )}

        <View style={styles.timelineCard}>
          <Text style={styles.infoCardTitle}>Status do Chamado</Text>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: COLORS.success }]} />
            <View>
              <Text style={styles.timelineLabel}>Chamado Recebido</Text>
              <Text style={styles.timelineTime}>Agora</Text>
            </View>
          </View>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: COLORS.grayMedium }]} />
            <Text style={[styles.timelineLabel, { color: COLORS.grayDark }]}>A Caminho</Text>
          </View>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: COLORS.grayMedium }]} />
            <Text style={[styles.timelineLabel, { color: COLORS.grayDark }]}>Chegada ao Local</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBtns}>
        <TouchableOpacity style={styles.declineBtn} onPress={handleDecline}>
          <Text style={styles.declineBtnText}>Recusar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept} disabled={accepting}>
          {accepting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="navigate" size={18} color={COLORS.white} />
              <Text style={styles.acceptBtnText}>Aceitar e Navegar</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: { padding: 4 },
  statusBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  scroll: { padding: 20, paddingBottom: 120 },
  sectionTitle: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', letterSpacing: 0.5, marginBottom: 4 },
  serviceType: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginBottom: 20 },
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.gray,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  clientAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientInfo: { flex: 1 },
  clientName: { fontWeight: 'bold', color: COLORS.text, fontSize: 16 },
  clientPhone: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  infoCard: {
    backgroundColor: COLORS.gray,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  infoCardTitle: { fontWeight: 'bold', color: COLORS.text, fontSize: 15, marginBottom: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', letterSpacing: 0.5 },
  infoValue: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  plateBadge: {
    backgroundColor: COLORS.secondary,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  plateText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  problemBox: { gap: 6 },
  problemText: { fontSize: 13, color: COLORS.textLight, lineHeight: 20 },
  photosCard: { backgroundColor: COLORS.gray, borderRadius: 14, padding: 16, marginBottom: 16 },
  photoCount: { fontSize: 11, color: COLORS.primary, fontWeight: '700' },
  vehiclePhoto: { width: '100%', height: 160, borderRadius: 10, marginTop: 10, resizeMode: 'cover' },
  timelineCard: { backgroundColor: COLORS.gray, borderRadius: 14, padding: 16, gap: 14 },
  timelineItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timelineDot: { width: 12, height: 12, borderRadius: 6 },
  timelineLabel: { fontWeight: '600', color: COLORS.text, fontSize: 14 },
  timelineTime: { fontSize: 12, color: COLORS.textLight },
  bottomBtns: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingBottom: 36,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray,
  },
  declineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  declineBtnText: { color: COLORS.danger, fontWeight: '600', fontSize: 15 },
  acceptBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acceptBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});

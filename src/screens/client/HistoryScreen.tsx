import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getHistory } from '../../services/requestService';
import { ServiceRequest, RequestStatus } from '../../types';
import { COLORS } from '../../theme/colors';

const STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: 'Aguardando', accepted: 'Aceito', on_way: 'A Caminho',
  arrived: 'No Local', completed: 'Concluído', cancelled: 'Cancelado',
};
const STATUS_COLORS: Record<RequestStatus, string> = {
  waiting: COLORS.warning, accepted: COLORS.info, on_way: COLORS.primary,
  arrived: COLORS.info, completed: COLORS.success, cancelled: COLORS.danger,
};

export default function HistoryScreen() {
  const { clearAuth } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await getHistory();
      setRequests(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const formatDate = (ts: any): string => {
    if (!ts) return '';
    const d = new Date(typeof ts === 'number' ? ts * 1000 : ts);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const renderItem = ({ item }: { item: ServiceRequest }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.serviceIconBox}>
          <Ionicons name="car-sport-outline" size={22} color={COLORS.primary} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.serviceType}>{item.serviceType || 'Guincho'}</Text>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + '20' }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
        </View>
      </View>
      {item.vehicleModel ? (
        <View style={styles.detailRow}>
          <Ionicons name="car-outline" size={14} color={COLORS.grayDark} />
          <Text style={styles.detailText}>{item.vehicleModel}{item.vehiclePlate ? ` · ${item.vehiclePlate}` : ''}</Text>
        </View>
      ) : null}
      {item.driverName ? (
        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={14} color={COLORS.grayDark} />
          <Text style={styles.detailText}>{item.driverName}</Text>
        </View>
      ) : null}
      {item.estimatedValue ? (
        <View style={styles.valueRow}>
          <Text style={styles.valueText}>R$ {item.estimatedValue.toFixed(2)}</Text>
          <Text style={styles.valuePaid}>PAGO</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Histórico</Text>
        <TouchableOpacity onPress={clearAuth}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="time-outline" size={56} color={COLORS.grayMedium} />
              <Text style={styles.emptyTitle}>Nenhuma solicitação ainda</Text>
              <Text style={styles.emptySubtitle}>Suas solicitações de guincho aparecerão aqui.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 60, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.gray },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.text },
  list: { padding: 16, gap: 12 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  serviceIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary + '15', justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  serviceType: { fontWeight: '600', color: COLORS.text, fontSize: 15 },
  dateText: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  detailText: { fontSize: 13, color: COLORS.textLight },
  valueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  valueText: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  valuePaid: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginTop: 16 },
  emptySubtitle: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', marginTop: 6 },
});

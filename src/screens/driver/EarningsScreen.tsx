import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getHistory } from '../../services/requestService';
import { ServiceRequest } from '../../types';
import { COLORS } from '../../theme/colors';

const SERVICE_ICONS: Record<string, any> = {
  'Guincho Plataforma': 'car-sport-outline',
  'Guincho Asa Delta': 'car-outline',
  'Troca de Pneu': 'ellipse-outline',
  'Recarga de Bateria': 'battery-charging-outline',
  Chaveiro: 'key-outline',
};

export default function EarningsScreen() {
  const { profile, refreshProfile, clearAuth } = useAuth();
  const [history, setHistory] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await getHistory();
      setHistory(data.filter((r) => r.status === 'completed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    refreshProfile();
  }, []);

  const toDate = (ts: any): Date | null => {
    if (!ts) return null;
    return new Date(typeof ts === 'number' ? ts * 1000 : ts);
  };

  const weekTotal = history
    .filter((r) => {
      const d = toDate(r.completedAt);
      if (!d) return false;
      return Date.now() - d.getTime() < 7 * 24 * 60 * 60 * 1000;
    })
    .reduce((sum, r) => sum + (r.estimatedValue ?? 0), 0);

  const formatDate = (ts: any): string => {
    const d = toDate(ts);
    if (!d) return '';
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();
    const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Hoje, ${time}`;
    if (isYesterday) return `Ontem, ${time}`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + `, ${time}`;
  };

  const renderItem = (item: ServiceRequest) => (
    <View key={item.id} style={styles.historyItem}>
      <View style={styles.historyIconBox}>
        <Ionicons
          name={SERVICE_ICONS[item.serviceType ?? ''] ?? 'car-sport-outline'}
          size={20}
          color={COLORS.primary}
        />
      </View>
      <View style={styles.historyInfo}>
        <Text style={styles.historyService}>{item.serviceType ?? 'Guincho'}</Text>
        <Text style={styles.historyDate}>
          {formatDate(item.completedAt)} · {item.clientAddress || 'Local'}
        </Text>
      </View>
      <View style={styles.historyValueBox}>
        <Text style={styles.historyValue}>
          R$ {(item.estimatedValue ?? 0).toFixed(2)}
        </Text>
        <Text style={styles.historyPaid}>PAGO</Text>
      </View>
    </View>
  );

  const DAYS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'];
  const today = new Date().getDay();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ganhos</Text>
        <TouchableOpacity onPress={clearAuth}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.earningsCard}>
          <Text style={styles.earningsLabel}>SALDO TOTAL DA SEMANA</Text>
          <Text style={styles.earningsValue}>R$ {weekTotal.toFixed(2)}</Text>
          <View style={styles.trendRow}>
            <Ionicons name="trending-up" size={14} color={COLORS.success} />
            <Text style={styles.trendText}>Esta semana</Text>
          </View>
        </View>

        <View style={styles.perfCard}>
          <View style={styles.perfHeader}>
            <Text style={styles.perfTitle}>Desempenho Diário</Text>
            <Text style={styles.perfSubtitle}>Últimos 7 dias</Text>
          </View>
          <View style={styles.chartRow}>
            {DAYS.map((day, i) => {
              const isToday = i === (today === 0 ? 6 : today - 1);
              return (
                <View key={day} style={styles.chartBar}>
                  <View
                    style={[
                      styles.chartBarFill,
                      {
                        height: 20 + Math.random() * 40,
                        backgroundColor: isToday ? COLORS.primary : COLORS.grayMedium,
                      },
                    ]}
                  />
                  <Text style={[styles.chartDay, isToday && { color: COLORS.primary, fontWeight: '700' }]}>
                    {isToday ? 'HOJE' : day}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle-outline" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{profile?.totalServices ?? 0}</Text>
            <Text style={styles.statLabel}>SERVIÇOS</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="star-outline" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>{(profile?.rating ?? 5.0).toFixed(1)}</Text>
            <Text style={styles.statLabel}>AVALIAÇÃO</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="wallet-outline" size={24} color={COLORS.primary} />
            <Text style={styles.statValue}>
              R$ {(profile?.earnings ?? 0).toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>TOTAL</Text>
          </View>
        </View>

        <View style={styles.historySection}>
          <View style={styles.historySectionHeader}>
            <Text style={styles.historyTitle}>Histórico Recente</Text>
            <Text style={styles.historyCount}>{history.length} serviços</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />
          ) : history.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="wallet-outline" size={48} color={COLORS.grayMedium} />
              <Text style={styles.emptyText}>Nenhum serviço concluído ainda</Text>
            </View>
          ) : (
            history.map(renderItem)
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray,
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.text },
  earningsCard: {
    backgroundColor: COLORS.secondary,
    margin: 16,
    borderRadius: 20,
    padding: 20,
  },
  earningsLabel: { fontSize: 11, color: COLORS.white, opacity: 0.7, fontWeight: '600', letterSpacing: 0.5 },
  earningsValue: { fontSize: 32, fontWeight: 'bold', color: COLORS.primary, marginTop: 6 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  trendText: { fontSize: 12, color: COLORS.success },
  perfCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 16,
  },
  perfHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  perfTitle: { fontWeight: 'bold', color: COLORS.text, fontSize: 15 },
  perfSubtitle: { fontSize: 12, color: COLORS.textLight },
  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 80 },
  chartBar: { flex: 1, alignItems: 'center', gap: 6 },
  chartBarFill: { width: '60%', borderRadius: 4, minHeight: 4 },
  chartDay: { fontSize: 9, color: COLORS.grayDark, fontWeight: '600' },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  statLabel: { fontSize: 10, color: COLORS.grayDark, fontWeight: '600', letterSpacing: 0.3 },
  historySection: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 16,
    padding: 16,
  },
  historySectionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  historyTitle: { fontWeight: 'bold', color: COLORS.text, fontSize: 15 },
  historyCount: { fontSize: 12, color: COLORS.textLight },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray,
  },
  historyIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyInfo: { flex: 1 },
  historyService: { fontWeight: '600', color: COLORS.text, fontSize: 14 },
  historyDate: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  historyValueBox: { alignItems: 'flex-end' },
  historyValue: { fontWeight: 'bold', color: COLORS.text, fontSize: 15 },
  historyPaid: { fontSize: 10, color: COLORS.success, fontWeight: '700', marginTop: 2 },
  loader: { paddingVertical: 24 },
  emptyContainer: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { color: COLORS.textLight, marginTop: 12, fontSize: 14 },
});

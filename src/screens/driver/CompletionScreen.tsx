import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { completeRequest } from '../../services/requestService';
import { DriverStackParamList } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<DriverStackParamList>;
type Route = RouteProp<DriverStackParamList, 'Completion'>;

export default function CompletionScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { requestId } = route.params;

  const [completionPhotoUri, setCompletionPhotoUri] = useState<string | null>(null);
  const [observations, setObservations] = useState('');
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      setCompletionPhotoUri(result.assets[0].uri);
    }
  };

  const handleFinalize = async () => {
    const parsedValue = parseFloat(value.replace(',', '.')) || 0;

    Alert.alert(
      'Finalizar Atendimento',
      'Confirme a conclusão do serviço. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setLoading(true);
            try {
              await completeRequest(requestId, completionPhotoUri ?? undefined, parsedValue);
              navigation.popToTop();
            } catch {
              Alert.alert('Erro', 'Não foi possível finalizar o atendimento.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resumo da Finalização</Text>
        <View style={styles.onlineBadge}>
          <Text style={styles.onlineBadgeText}>ONLINE</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.valueCard}>
          <Text style={styles.label}>VALOR DO SERVIÇO (R$)</Text>
          <TextInput
            style={styles.valueInput}
            placeholder="0,00"
            value={value}
            onChangeText={setValue}
            keyboardType="numeric"
            placeholderTextColor={COLORS.grayDark}
          />
        </View>

        <View style={styles.photosCard}>
          <Text style={styles.sectionTitle}>FOTOS DO SERVIÇO CONCLUÍDO</Text>
          <View style={styles.photoRow}>
            <TouchableOpacity style={styles.addPhotoBtn} onPress={pickPhoto}>
              <Ionicons name="camera-outline" size={24} color={COLORS.grayDark} />
              <Text style={styles.addPhotoText}>ADICIONAR</Text>
            </TouchableOpacity>
            {completionPhotoUri && (
              <View style={styles.photoPreviewBox}>
                <Image source={{ uri: completionPhotoUri }} style={styles.photoPreview} />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setCompletionPhotoUri(null)}
                >
                  <Ionicons name="close-circle" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        <View style={styles.obsCard}>
          <Text style={styles.sectionTitle}>OBSERVAÇÕES FINAIS (OPCIONAL)</Text>
          <TextInput
            style={styles.obsInput}
            placeholder="Ex: Veículo entregue na oficina indicada sem novas avarias. Chaves deixadas na recepção."
            value={observations}
            onChangeText={setObservations}
            multiline
            numberOfLines={4}
            placeholderTextColor={COLORS.grayDark}
          />
        </View>

        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.primary} />
          <Text style={styles.securityText}>
            A finalização requer confirmação de localização via GPS para processamento do pagamento.
          </Text>
        </View>

        <TouchableOpacity style={styles.finalizeBtn} onPress={handleFinalize} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Text style={styles.finalizeBtnText}>FINALIZAR ATENDIMENTO</Text>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: 'bold', color: COLORS.text },
  onlineBadge: {
    backgroundColor: COLORS.success,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  onlineBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  valueCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  label: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  valueInput: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
    paddingBottom: 8,
  },
  photosCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 12, letterSpacing: 0.5 },
  photoRow: { flexDirection: 'row', gap: 10 },
  addPhotoBtn: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.grayMedium,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.gray,
  },
  addPhotoText: { fontSize: 9, color: COLORS.grayDark, fontWeight: '600', marginTop: 4 },
  photoPreviewBox: { position: 'relative' },
  photoPreview: { width: 80, height: 80, borderRadius: 10, resizeMode: 'cover' },
  removePhotoBtn: { position: 'absolute', top: -6, right: -6, backgroundColor: COLORS.white, borderRadius: 10 },
  obsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  obsInput: {
    borderWidth: 1,
    borderColor: COLORS.grayMedium,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: COLORS.text,
    height: 90,
    textAlignVertical: 'top',
    backgroundColor: COLORS.gray,
  },
  securityNote: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFF8E7',
    borderRadius: 12,
    padding: 14,
    alignItems: 'flex-start',
  },
  securityText: { flex: 1, fontSize: 12, color: COLORS.text, lineHeight: 18 },
  finalizeBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  finalizeBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});

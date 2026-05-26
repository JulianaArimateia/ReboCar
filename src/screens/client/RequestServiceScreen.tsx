import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  ScrollView, Image, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getCurrentLocation } from '../../services/locationService';
import { createRequest } from '../../services/requestService';
import { ClientStackParamList, GeoLocation } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<ClientStackParamList>;

const SERVICE_TYPES = ['Guincho Plataforma', 'Guincho Asa Delta', 'Troca de Pneu', 'Recarga de Bateria', 'Chaveiro'];

export default function RequestServiceScreen() {
  const navigation = useNavigation<Nav>();
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [destination, setDestination] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [vehiclePhotoUri, setVehiclePhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { getCurrentLocation().then(setLocation).catch(() => {}); }, []);

  const pickPhoto = async (fromCamera: boolean) => {
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6, allowsEditing: true })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6, allowsEditing: true });
    if (!result.canceled && result.assets[0]) setVehiclePhotoUri(result.assets[0].uri);
  };

  const handlePhotoPress = () =>
    Alert.alert('Foto do veículo', 'Como deseja adicionar a foto?', [
      { text: 'Câmera', onPress: () => pickPhoto(true) },
      { text: 'Galeria', onPress: () => pickPhoto(false) },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  const handleSubmit = async () => {
    if (!vehicleModel.trim() || !vehiclePlate.trim()) {
      Alert.alert('Campos obrigatórios', 'Informe o modelo e a placa do veículo.');
      return;
    }
    if (!location) {
      Alert.alert('Localização', 'Aguardando localização GPS...');
      return;
    }
    setLoading(true);
    try {
      const requestId = await createRequest({
        clientLocation: location,
        destinationAddress: destination,
        vehicleModel: vehicleModel.trim(),
        vehiclePlate: vehiclePlate.trim().toUpperCase(),
        problemDescription: problemDescription.trim(),
        serviceType,
        vehiclePhotoUri: vehiclePhotoUri ?? undefined,
      });
      navigation.replace('Tracking', { requestId });
    } catch (error: any) {
      const msg = error?.response?.status === 409
        ? 'Você já possui uma solicitação ativa.'
        : 'Não foi possível criar a solicitação. Verifique se o servidor está rodando.';
      Alert.alert('Erro', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reportar Incidente</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionDesc}>Informe os detalhes do veículo e fotos do problema para solicitar assistência imediata.</Text>

        <Text style={styles.sectionTitle}>| Informações do Veículo</Text>

        <Text style={styles.label}>MODELO DO VEÍCULO</Text>
        <TextInput style={styles.input} placeholder="Ex: Toyota Camry 2022" value={vehicleModel} onChangeText={setVehicleModel} autoCapitalize="words" placeholderTextColor={COLORS.grayDark} />

        <Text style={styles.label}>PLACA</Text>
        <TextInput style={styles.input} placeholder="Ex: ABC-1234" value={vehiclePlate} onChangeText={setVehiclePlate} autoCapitalize="characters" placeholderTextColor={COLORS.grayDark} />

        <Text style={styles.label}>TIPO DE SERVIÇO</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.serviceRow}>
          {SERVICE_TYPES.map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.serviceChip, serviceType === type && styles.serviceChipActive]}
              onPress={() => setServiceType(type)}
            >
              <Text style={[styles.serviceChipText, serviceType === type && styles.serviceChipTextActive]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>DESCRIÇÃO DO PROBLEMA</Text>
        <TextInput style={[styles.input, styles.textArea]} placeholder="Descreva o problema do veículo..." value={problemDescription} onChangeText={setProblemDescription} multiline numberOfLines={3} placeholderTextColor={COLORS.grayDark} />

        <Text style={styles.label}>DESTINO (opcional)</Text>
        <TextInput style={styles.input} placeholder="Para onde levar o veículo?" value={destination} onChangeText={setDestination} placeholderTextColor={COLORS.grayDark} />

        <Text style={styles.sectionTitle}>| Fotos do Dano</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity style={styles.photoBox} onPress={handlePhotoPress}>
            {vehiclePhotoUri
              ? <Image source={{ uri: vehiclePhotoUri }} style={styles.photoPreview} />
              : <><Ionicons name="camera-outline" size={28} color={COLORS.grayDark} /><Text style={styles.photoLabel}>ADICIONAR FOTO</Text></>}
          </TouchableOpacity>
        </View>

        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.primary} />
          <Text style={styles.securityText}>A finalização requer confirmação de localização via GPS para processamento.</Text>
        </View>

        <TouchableOpacity style={styles.confirmBtn} onPress={handleSubmit} disabled={loading}>
          {loading
            ? <ActivityIndicator color={COLORS.white} />
            : <><Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} /><Text style={styles.confirmBtnText}>Confirmar e Solicitar</Text></>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.gray, gap: 16 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  scroll: { padding: 20, paddingBottom: 40 },
  sectionDesc: { fontSize: 13, color: COLORS.textLight, marginBottom: 20, lineHeight: 20 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.secondary, marginBottom: 14, marginTop: 8, borderLeftWidth: 3, borderLeftColor: COLORS.primary, paddingLeft: 8 },
  label: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 6, letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 10, padding: 14, fontSize: 15, color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.gray },
  textArea: { height: 80, textAlignVertical: 'top' },
  serviceRow: { marginBottom: 16 },
  serviceChip: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, backgroundColor: COLORS.gray },
  serviceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceChipText: { fontSize: 13, color: COLORS.text },
  serviceChipTextActive: { color: COLORS.white, fontWeight: '600' },
  photoRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  photoBox: { width: 110, height: 110, borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 12, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.gray, overflow: 'hidden' },
  photoLabel: { fontSize: 11, color: COLORS.grayDark, marginTop: 6 },
  photoPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  securityNote: { flexDirection: 'row', gap: 10, backgroundColor: '#FFF8E7', borderRadius: 10, padding: 12, marginBottom: 20, alignItems: 'flex-start' },
  securityText: { flex: 1, fontSize: 12, color: COLORS.text, lineHeight: 18 },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  confirmBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
});

import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput,
  Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { submitRating } from '../../services/requestService';
import { ClientStackParamList } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<ClientStackParamList>;
type Route = RouteProp<ClientStackParamList, 'Rating'>;

const RATING_TAGS = ['Pontual', 'Cordial', 'Equipamento Limpo', 'Profissional', 'Rápido'];

export default function RatingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { requestId, driverName, driverVehiclePlate } = route.params;

  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Avaliação', 'Selecione uma nota de 1 a 5 estrelas.');
      return;
    }
    setLoading(true);
    try {
      await submitRating(requestId, rating, comment, selectedTags);
      navigation.popToTop();
    } catch {
      Alert.alert('Erro', 'Não foi possível enviar a avaliação.');
    } finally {
      setLoading(false);
    }
  };

  const displayStars = hoveredStar || rating;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.popToTop()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ReboCar</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.completedBadge}>
          <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
          <Text style={styles.completedTitle}>Serviço Concluído</Text>
          <Text style={styles.completedSubtitle}>Como foi sua experiência com nosso parceiro?</Text>
        </View>

        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}>
            <Ionicons name="person" size={36} color={COLORS.white} />
          </View>
          <Text style={styles.driverName}>{driverName || 'Guincheiro'}</Text>
          {driverVehiclePlate ? (
            <Text style={styles.driverPlate}>GUINCHO · {driverVehiclePlate}</Text>
          ) : null}
          <Text style={styles.ratingLabel}>SUA AVALIAÇÃO</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                onPressIn={() => setHoveredStar(star)}
                onPressOut={() => setHoveredStar(0)}
                style={styles.starBtn}
              >
                <Ionicons
                  name={star <= displayStars ? 'star' : 'star-outline'}
                  size={36}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.tagsLabel}>COMENTÁRIO (OPCIONAL)</Text>
        <TextInput
          style={styles.commentInput}
          placeholder="Conte-nos como foi o atendimento..."
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={3}
          placeholderTextColor={COLORS.grayDark}
        />

        <View style={styles.tagsRow}>
          {RATING_TAGS.map((tag) => (
            <TouchableOpacity
              key={tag}
              style={[styles.tag, selectedTags.includes(tag) && styles.tagActive]}
              onPress={() => toggleTag(tag)}
            >
              <Text style={[styles.tagText, selectedTags.includes(tag) && styles.tagTextActive]}>
                {tag}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.submitBtnText}>Finalizar e Voltar ao Início →</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.popToTop()} style={styles.skipBtn}>
          <Text style={styles.skipBtnText}>Pular avaliação</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16, gap: 16 },
  closeBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary },
  scroll: { padding: 20, paddingBottom: 40 },
  completedBadge: { alignItems: 'center', marginBottom: 24 },
  completedTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginTop: 8 },
  completedSubtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 4, textAlign: 'center' },
  driverCard: { backgroundColor: COLORS.gray, borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 24 },
  driverAvatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  driverName: { fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  driverPlate: { fontSize: 12, color: COLORS.textLight, marginTop: 4, marginBottom: 16 },
  ratingLabel: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', letterSpacing: 0.5, marginBottom: 10 },
  starsRow: { flexDirection: 'row', gap: 4 },
  starBtn: { padding: 4 },
  tagsLabel: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  commentInput: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 12, padding: 14, fontSize: 14, color: COLORS.text, height: 80, textAlignVertical: 'top', marginBottom: 16, backgroundColor: COLORS.gray },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 28 },
  tag: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.gray },
  tagActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tagText: { fontSize: 13, color: COLORS.text },
  tagTextActive: { color: COLORS.white, fontWeight: '600' },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 12 },
  submitBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  skipBtn: { alignItems: 'center' },
  skipBtnText: { color: COLORS.grayDark, fontSize: 14 },
});

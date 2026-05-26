import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { login } from '../../services/authService';
import { useAuth, mapUser } from '../../contexts/AuthContext';
import { AuthStackParamList } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<AuthStackParamList, 'Login'>;

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha o e-mail e a senha.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await login(email.trim(), password);
      await setAuth(token, mapUser(user));
    } catch (error: any) {
      const status = error?.response?.status;
      const msg =
        status === 401
          ? 'E-mail ou senha incorretos.'
          : 'Erro ao fazer login. Verifique se o servidor está rodando.';
      Alert.alert('Erro', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.logoBox}>
          <Ionicons name="car-sport" size={64} color={COLORS.white} />
          <Text style={styles.logoText}>ReboCar</Text>
          <Text style={styles.logoSub}>Sua segurança na estrada a apenas um toque</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Bem-vindo de volta</Text>

          <Text style={styles.label}>E-MAIL</Text>
          <TextInput
            style={styles.input}
            placeholder="exemplo@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor={COLORS.grayDark}
          />

          <Text style={styles.label}>SENHA</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholderTextColor={COLORS.grayDark}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((v) => !v)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={22}
                color={COLORS.grayDark}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.btnPrimary} onPress={handleLogin} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.btnPrimaryText}>Entrar →</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OU CADASTRE-SE COMO</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.registerRow}>
            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={() => navigation.navigate('RegisterClient')}
            >
              <Ionicons name="person-outline" size={18} color={COLORS.text} />
              <Text style={styles.btnSecondaryText}>Cliente</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnSecondary, { backgroundColor: COLORS.secondary }]}
              onPress={() => navigation.navigate('RegisterDriver')}
            >
              <Ionicons name="car-outline" size={18} color={COLORS.white} />
              <Text style={[styles.btnSecondaryText, { color: COLORS.white }]}>Guincheiro</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primary },
  scroll: { flexGrow: 1 },
  logoBox: { alignItems: 'center', paddingTop: 80, paddingBottom: 32 },
  logoText: { fontSize: 36, fontWeight: 'bold', color: COLORS.white, marginTop: 8 },
  logoSub: { fontSize: 14, color: COLORS.white, opacity: 0.85, textAlign: 'center', marginTop: 4 },
  card: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 28,
    paddingTop: 32,
  },
  title: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginBottom: 24 },
  label: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 6, letterSpacing: 0.5 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.grayMedium,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 16,
    backgroundColor: COLORS.gray,
  },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  eyeBtn: { position: 'absolute', right: 14, top: 14 },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  btnPrimaryText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.grayMedium },
  dividerText: { marginHorizontal: 8, fontSize: 11, color: COLORS.grayDark, fontWeight: '600' },
  registerRow: { flexDirection: 'row', gap: 12 },
  btnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.grayMedium,
    borderRadius: 12,
    padding: 14,
    backgroundColor: COLORS.gray,
  },
  btnSecondaryText: { fontWeight: '600', fontSize: 14, color: COLORS.text },
});

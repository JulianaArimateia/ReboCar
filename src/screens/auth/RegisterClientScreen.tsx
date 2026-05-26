import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { registerClient } from '../../services/authService';
import { useAuth, mapUser } from '../../contexts/AuthContext';
import { AuthStackParamList } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<AuthStackParamList, 'RegisterClient'>;

export default function RegisterClientScreen() {
  const navigation = useNavigation<Nav>();
  const { setAuth } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Senha inválida', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (!accepted) {
      Alert.alert('Termos', 'Aceite os termos de serviço para continuar.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await registerClient({
        name: name.trim(), email: email.trim(), phone: phone.trim(), password,
      });
      await setAuth(token, mapUser(user));
    } catch (error: any) {
      const status = error?.response?.status;
      const msg = status === 409 ? 'Este e-mail já está em uso.' : 'Erro ao criar conta. Verifique se o servidor está rodando.';
      Alert.alert('Erro', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ReboCar</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Crie sua conta</Text>
          <Text style={styles.subtitle}>Pronto para a estrada com a segurança da ReboCar.</Text>

          <Text style={styles.label}>NOME COMPLETO</Text>
          <TextInput style={styles.input} placeholder="Ex: João Silva" value={name} onChangeText={setName} autoCapitalize="words" placeholderTextColor={COLORS.grayDark} />

          <Text style={styles.label}>E-MAIL</Text>
          <TextInput style={styles.input} placeholder="nome@exemplo.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor={COLORS.grayDark} />

          <Text style={styles.label}>TELEFONE CELULAR</Text>
          <TextInput style={styles.input} placeholder="(11) 99999-9999" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={COLORS.grayDark} />

          <Text style={styles.label}>SENHA</Text>
          <View style={styles.passwordRow}>
            <TextInput style={[styles.input, styles.passwordInput]} placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholderTextColor={COLORS.grayDark} />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((v) => !v)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={COLORS.grayDark} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.checkRow} onPress={() => setAccepted((v) => !v)}>
            <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={22} color={accepted ? COLORS.primary : COLORS.grayDark} />
            <Text style={styles.checkText}>Eu li e aceito os <Text style={styles.link}>Termos de Serviço</Text> e a <Text style={styles.link}>Política de Privacidade</Text></Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnPrimary} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnPrimaryText}>Criar Conta →</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLink}>
            <Text style={styles.loginLinkText}>Já possui uma conta? <Text style={styles.link}>Entrar</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primary },
  scroll: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 60, paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  card: { flex: 1, backgroundColor: COLORS.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingTop: 32 },
  title: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginBottom: 24 },
  label: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 6, letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 10, padding: 14, fontSize: 15, color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.gray },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  eyeBtn: { position: 'absolute', right: 14, top: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 24 },
  checkText: { flex: 1, fontSize: 13, color: COLORS.textLight, lineHeight: 20 },
  link: { color: COLORS.primary, fontWeight: '600' },
  btnPrimary: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16 },
  btnPrimaryText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  loginLink: { alignItems: 'center' },
  loginLinkText: { fontSize: 14, color: COLORS.textLight },
});

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { registerDriver } from '../../services/authService';
import { useAuth, mapUser } from '../../contexts/AuthContext';
import { AuthStackParamList } from '../../types';
import { COLORS } from '../../theme/colors';

type Nav = StackNavigationProp<AuthStackParamList, 'RegisterDriver'>;

export default function RegisterDriverScreen() {
  const navigation = useNavigation<Nav>();
  const { setAuth } = useAuth();
  const [step, setStep] = useState(1);

  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [cnh, setCnh] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleStep1 = () => {
    if (!name.trim() || !cpf.trim() || !cnh.trim() || !email.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha nome, CPF, CNH e e-mail.');
      return;
    }
    setStep(2);
  };

  const handleRegister = async () => {
    if (!phone.trim() || !password.trim() || !vehicleModel.trim() || !vehiclePlate.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Senha inválida', 'Mínimo 6 caracteres.');
      return;
    }
    if (!accepted) {
      Alert.alert('Termos', 'Aceite os termos para continuar.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await registerDriver({
        name: name.trim(), email: email.trim(), phone: phone.trim(), password,
        cnh: cnh.trim(), vehicleModel: vehicleModel.trim(), vehiclePlate: vehiclePlate.trim().toUpperCase(),
      });
      await setAuth(token, mapUser(user));
    } catch (error: any) {
      const status = error?.response?.status;
      const msg = status === 409 ? 'Este e-mail já está em uso.' : 'Erro ao criar conta.';
      Alert.alert('Erro', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => (step === 1 ? navigation.goBack() : setStep(1))} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cadastro de Motorista · REBOCAR</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>PASSO {step} DE 2</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${step * 50}%` }]} />
            </View>
          </View>

          {step === 1 ? (
            <>
              <Text style={styles.title}>Seja bem-vindo, parceiro.</Text>
              <Text style={styles.sectionTitle}>| Informações Básicas</Text>

              <Text style={styles.label}>NOME COMPLETO</Text>
              <TextInput style={styles.input} placeholder="Como consta no documento" value={name} onChangeText={setName} autoCapitalize="words" placeholderTextColor={COLORS.grayDark} />

              <Text style={styles.label}>CPF</Text>
              <TextInput style={styles.input} placeholder="000.000.000-00" value={cpf} onChangeText={setCpf} keyboardType="numeric" placeholderTextColor={COLORS.grayDark} />

              <Text style={styles.label}>E-MAIL</Text>
              <TextInput style={styles.input} placeholder="exemplo@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor={COLORS.grayDark} />

              <Text style={styles.sectionTitle}>| Documentação (CNH)</Text>

              <Text style={styles.label}>NÚMERO DA CNH</Text>
              <TextInput style={styles.input} placeholder="00000000000" value={cnh} onChangeText={setCnh} keyboardType="numeric" placeholderTextColor={COLORS.grayDark} />

              <TouchableOpacity style={styles.btnPrimary} onPress={handleStep1}>
                <Text style={styles.btnPrimaryText}>PROSSEGUIR PARA VEÍCULO →</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.title}>Dados do veículo e acesso</Text>
              <Text style={styles.sectionTitle}>| Veículo Guincho</Text>

              <Text style={styles.label}>MODELO DO GUINCHO</Text>
              <TextInput style={styles.input} placeholder="Ex: Ford Cargo 2428" value={vehicleModel} onChangeText={setVehicleModel} autoCapitalize="words" placeholderTextColor={COLORS.grayDark} />

              <Text style={styles.label}>PLACA DO GUINCHO</Text>
              <TextInput style={styles.input} placeholder="Ex: ABC-1234" value={vehiclePlate} onChangeText={setVehiclePlate} autoCapitalize="characters" placeholderTextColor={COLORS.grayDark} />

              <Text style={styles.sectionTitle}>| Dados de Acesso</Text>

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
                <Text style={styles.checkText}>Li e aceito os <Text style={styles.link}>Termos de Uso</Text> e a <Text style={styles.link}>Política de Privacidade</Text> da ReboCar.</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.btnPrimary} onPress={handleRegister} disabled={loading}>
                {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnPrimaryText}>Criar Conta →</Text>}
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLink}>
            <Text style={styles.loginLinkText}>Já possui uma conta? <Text style={styles.link}>Entrar</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  scroll: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 60, paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.white, flex: 1 },
  card: { flex: 1, backgroundColor: COLORS.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingTop: 28 },
  progressRow: { marginBottom: 20 },
  progressText: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 6 },
  progressBar: { height: 4, backgroundColor: COLORS.grayMedium, borderRadius: 4 },
  progressFill: { height: 4, backgroundColor: COLORS.primary, borderRadius: 4 },
  title: { fontSize: 22, fontWeight: 'bold', color: COLORS.text, marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.secondary, marginBottom: 14, marginTop: 4, borderLeftWidth: 3, borderLeftColor: COLORS.primary, paddingLeft: 8 },
  label: { fontSize: 11, color: COLORS.grayDark, fontWeight: '600', marginBottom: 6, letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: COLORS.grayMedium, borderRadius: 10, padding: 14, fontSize: 15, color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.gray },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  eyeBtn: { position: 'absolute', right: 14, top: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 24 },
  checkText: { flex: 1, fontSize: 13, color: COLORS.textLight, lineHeight: 20 },
  link: { color: COLORS.primary, fontWeight: '600' },
  btnPrimary: { backgroundColor: COLORS.primary, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 16 },
  btnPrimaryText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  loginLink: { alignItems: 'center' },
  loginLinkText: { fontSize: 14, color: COLORS.textLight },
});

import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../contexts/AuthContext';
import { AuthStackParamList } from '../types';
import { COLORS } from '../theme/colors';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterClientScreen from '../screens/auth/RegisterClientScreen';
import RegisterDriverScreen from '../screens/auth/RegisterDriverScreen';
import ClientNavigator from './ClientNavigator';
import DriverNavigator from './DriverNavigator';

const AuthStack = createStackNavigator<AuthStackParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="RegisterClient" component={RegisterClientScreen} />
      <AuthStack.Screen name="RegisterDriver" component={RegisterDriverScreen} />
    </AuthStack.Navigator>
  );
}

export default function RootNavigator() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.white} />
      </View>
    );
  }

  if (!profile) return <AuthNavigator />;
  if (profile.role === 'driver') return <DriverNavigator />;
  return <ClientNavigator />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
});

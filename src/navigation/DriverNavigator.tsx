import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { DriverStackParamList, DriverTabParamList } from '../types';
import { COLORS } from '../theme/colors';

import DriverHomeScreen from '../screens/driver/DriverHomeScreen';
import EarningsScreen from '../screens/driver/EarningsScreen';
import ServiceRequestScreen from '../screens/driver/ServiceRequestScreen';
import NavigationScreen from '../screens/driver/NavigationScreen';
import CompletionScreen from '../screens/driver/CompletionScreen';

const Tab = createBottomTabNavigator<DriverTabParamList>();
const Stack = createStackNavigator<DriverStackParamList>();

function DriverTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, string> = {
            DriverHome: focused ? 'car' : 'car-outline',
            Earnings: focused ? 'wallet' : 'wallet-outline',
          };
          return <Ionicons name={icons[route.name] as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.grayDark,
        headerShown: false,
      })}
    >
      <Tab.Screen name="DriverHome" component={DriverHomeScreen} options={{ title: 'Solicitações' }} />
      <Tab.Screen name="Earnings" component={EarningsScreen} options={{ title: 'Ganhos' }} />
    </Tab.Navigator>
  );
}

export default function DriverNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DriverTabs" component={DriverTabs} />
      <Stack.Screen
        name="ServiceRequest"
        component={ServiceRequestScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="Navigation" component={NavigationScreen} />
      <Stack.Screen name="Completion" component={CompletionScreen} />
    </Stack.Navigator>
  );
}

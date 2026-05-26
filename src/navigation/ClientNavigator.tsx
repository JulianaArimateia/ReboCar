import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ClientStackParamList, ClientTabParamList } from '../types';
import { COLORS } from '../theme/colors';

import HomeMapScreen from '../screens/client/HomeMapScreen';
import HistoryScreen from '../screens/client/HistoryScreen';
import RequestServiceScreen from '../screens/client/RequestServiceScreen';
import TrackingScreen from '../screens/client/TrackingScreen';
import RatingScreen from '../screens/client/RatingScreen';

const Tab = createBottomTabNavigator<ClientTabParamList>();
const Stack = createStackNavigator<ClientStackParamList>();

function ClientTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, string> = {
            HomeMap: focused ? 'map' : 'map-outline',
            History: focused ? 'time' : 'time-outline',
          };
          return <Ionicons name={icons[route.name] as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.grayDark,
        headerShown: false,
      })}
    >
      <Tab.Screen name="HomeMap" component={HomeMapScreen} options={{ title: 'Mapa' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ title: 'Histórico' }} />
    </Tab.Navigator>
  );
}

export default function ClientNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ClientTabs" component={ClientTabs} />
      <Stack.Screen
        name="RequestService"
        component={RequestServiceScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="Tracking" component={TrackingScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
    </Stack.Navigator>
  );
}

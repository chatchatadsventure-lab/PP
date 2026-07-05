import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home, ClipboardList, MessageSquare, Bell } from 'lucide-react-native';
import { COLORS } from '../theme/colors';

import HomeScreen from '../screens/Relative/HomeScreen';
import ReportScreen from '../screens/Relative/ReportScreen';
import CaregiverEvaluationScreen from '../screens/Relative/CaregiverEvaluationScreen'; 
import ChatScreen from '../screens/Relative/ChatScreen';
import ChatDetailScreen from '../screens/Relative/ChatDetailScreen';
import AlertScreen from '../screens/Relative/AlertScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ReportStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: '#fff',
      }}
    >
      <Stack.Screen name="ReportMain" component={ReportScreen} options={{ title: 'Today\'s Reports' }} />
      <Stack.Screen name="CaregiverEvaluation" component={CaregiverEvaluationScreen} options={{ title: 'ประเมินการดูแล' }} />
    </Stack.Navigator>
  );
}

function ChatStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: '#fff',
      }}
    >
      <Stack.Screen name="ChatList" component={ChatScreen} options={{ title: 'Chat' }} />
      <Stack.Screen name="ChatDetail" component={ChatDetailScreen} options={({ route }) => ({ title: route.params?.name || 'Chat' })} />
    </Stack.Navigator>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: '#fff',
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home', tabBarIcon: ({ color }) => <Home color={color} /> }} />
      <Tab.Screen name="Report" component={ReportStack} options={{ title: 'Report', tabBarIcon: ({ color }) => <ClipboardList color={color} />, headerShown: false }} />
      <Tab.Screen name="Chat" component={ChatStack} options={{ title: 'Chat', tabBarIcon: ({ color }) => <MessageSquare color={color} />, headerShown: false }} />
      <Tab.Screen name="Alert" component={AlertScreen} options={{ title: 'Alert', tabBarIcon: ({ color }) => <Bell color={color} /> }} />
    </Tab.Navigator>
  );
}
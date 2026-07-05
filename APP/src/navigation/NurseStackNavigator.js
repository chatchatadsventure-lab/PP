//src/navigation/NurseStackNavigator.js
import React from 'react';
import { View, Alert, Platform, StyleSheet } from 'react-native';

import { useSOSSocket } from '../hooks/nurse/useSOSSocket';
import { useNotificationSocket } from '../hooks/nurse/useNotificationSocket';
import { SOSGlobalBanner, CallNurseBanner } from './NurseTabNavigator';
import { createStackNavigator } from '@react-navigation/stack';
import NurseTabNavigator from './NurseTabNavigator'; 
import SchedulesScreen from '../screens/nurse/Schedules/SchedulesScreen';
import NurseTasksScreen from '../screens/nurse/Home/NurseTasksScreen';
import CareReportScreen from '../screens/nurse/QuickActions/CareReportScreen';
import ChatDetailScreen from '../screens/nurse/Chat/ChatDetailScreen';
import AddMedScreen from '../screens/nurse/Meds/AddMedScreen';
import AddTaskScreen from '../screens/nurse/Schedules/AddTaskScreen';
import EmergencyScreen from '../screens/nurse/QuickActions/EmergencyScreen';
import MealsScreen from '../screens/nurse/QuickActions/Meals/MealsScreen';
//import TDEECalculatorScreen from '../screens/nurse/QuickActions/TDEECalculatorScreen';
import QuickCalculateScreen from '../screens/nurse/QuickActions/QuickCalculateScreen';
import TDEECalculatorScreen from '../screens/nurse/QuickActions/TDEECalculatorScreen'; 
import MedsScreen from '../screens/nurse/Meds/MedsScreen';
import ChatScreen from '../screens/nurse/Chat/ChatScreen';
import NotificationScreen from '../screens/nurse/Notifications/NotificationScreen';


const Stack = createStackNavigator();

function BannerWrapper({ children }) {
  const { activeSOS, removeSOS } = useSOSSocket();
  const { callNurseAlerts, dismissCallNurse } = useNotificationSocket();
  // ✅ useNavigation ใช้ได้ตรงนี้เพราะ BannerWrapper render อยู่ใน NavigationContainer
  // แต่ต้องอยู่ใน Stack screen จึงจะมองเห็น 'Emergency'
  // วิธีแก้: ใช้ InnerBanner ที่ render ใน Stack context แทน
  return (
    <View style={{ flex: 1 }}>
      {children}
      <FloatingBanners
        activeSOS={activeSOS}
        removeSOS={removeSOS}
        callNurseAlerts={callNurseAlerts}
        dismissCallNurse={dismissCallNurse}
      />
    </View>
  );
}

function FloatingBanners({ activeSOS, removeSOS, callNurseAlerts, dismissCallNurse }) {
  return (
    <>
      <SOSGlobalBanner sosList={activeSOS} removeSOS={removeSOS} />
      <CallNurseBanner
        alerts={callNurseAlerts}
        dismissCallNurse={dismissCallNurse}
        sosCount={activeSOS.length}
      />
    </>
  );
}

export default function NurseStackNavigator() {
  return (
    <BannerWrapper>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={NurseTabNavigator} />
      <Stack.Screen name="NurseTasks" component={NurseTasksScreen} />
      <Stack.Screen name="Schedules" component={SchedulesScreen} />
      <Stack.Screen name="Meds" component={MedsScreen} />
      <Stack.Screen 
        name="CareReport" 
        component={CareReportScreen} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
      <Stack.Screen name="AddMed" component={AddMedScreen} />
      <Stack.Screen name="AddTask" component={AddTaskScreen} />
      <Stack.Screen name="Emergency" component={EmergencyScreen} />
      <Stack.Screen name="Meals" component={MealsScreen} />
      <Stack.Screen name="TDEECalculator" component={TDEECalculatorScreen} />
      <Stack.Screen name="QuickCalculate" component={QuickCalculateScreen} />
      <Stack.Screen name="Notifications" component={NotificationScreen} />
      </Stack.Navigator>
    </BannerWrapper>
  );
}
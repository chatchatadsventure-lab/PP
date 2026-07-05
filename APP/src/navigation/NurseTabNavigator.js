// src/navigation/NurseTabNavigator.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { navigateTo } from './navigationRef';
import NurseHomeScreen from '../screens/nurse/Home/NurseHomeScreen';
import SchedulesScreen from '../screens/nurse/Schedules/SchedulesScreen';
import MedsScreen from '../screens/nurse/Meds/MedsScreen';
import ChatScreen from '../screens/nurse/Chat/ChatScreen';
import ProfileScreen from '../screens/nurse/Profile/ProfileScreen';
import { useSOSSocket } from '../hooks/nurse/useSOSSocket';
import { useNotificationSocket } from '../hooks/nurse/useNotificationSocket';
import { respondSOS } from '../services/apiClient';

const Tab = createBottomTabNavigator();

function SchedulesTabButton(props) {
  const navigation = useNavigation();
  return <TouchableOpacity {...props} onPress={() => navigation.navigate('Schedules')} />;
}

function MedsTabButton(props) {
  const navigation = useNavigation();
  return <TouchableOpacity {...props} onPress={() => navigation.navigate('Meds')} />;
}

// ── Global SOS Banner ────────────────────────────────────────────
export function SOSGlobalBanner({ sosList, removeSOS }) {
  if (!sosList || sosList.length === 0) return null;

  const handleRespond = async (sos) => {
    try {
      await respondSOS(sos._id);
      removeSOS(sos._id);
      navigateTo('Emergency');
    } catch (e) {
      console.log('respondSOS error status:', e.response?.status);
      console.log('respondSOS error data:', JSON.stringify(e.response?.data));
      Alert.alert('Error', `ไม่สามารถรับเรื่องได้\nStatus: ${e.response?.status}\n${JSON.stringify(e.response?.data)}`);
    }
  };

  return (
    <View style={styles.bannerContainer}>
      {sosList.map((sos) => (
        <View key={String(sos._id)} style={styles.sosBanner}>
          <View style={styles.bannerLeft}>
            <View style={[styles.pulseWrapper, { backgroundColor: 'rgba(211,47,47,0.15)' }]}>
              <View style={[styles.pulseDot, { backgroundColor: '#D32F2F' }]} />
            </View>
            <View>
              <Text style={styles.bannerTitle}>🚨 SOS Alert</Text>
              <Text style={styles.bannerSub} numberOfLines={1}>
                {sos.elderly?.userId?.name || 'ผู้สูงอายุ'}
                {sos.elderly?.room ? `  •  ห้อง ${sos.elderly.room}` : ''}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: 'white' }]}
            onPress={() => handleRespond(sos)}
            activeOpacity={0.8}
          >
            <Ionicons name="hand-right" size={14} color="#D32F2F" />
            <Text style={[styles.actionBtnText, { color: '#D32F2F' }]}>รับเรื่อง</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

// ── Global Call Nurse Banner ─────────────────────────────────────
export function CallNurseBanner({ alerts, dismissCallNurse, sosCount = 0 }) {
  if (!alerts || alerts.length === 0) return null;

  // แต่ละ SOS banner สูงประมาณ 60px + gap 8px
  const sosOffset = sosCount * 68;
  const baseTop = Platform.OS === 'ios' ? 54 : 36;

  const handleAcknowledge = (alert) => {
    Alert.alert(
      '🔔 รับทราบ',
      `รับทราบการเรียกของ ${alert.elderly?.userId?.name || 'ผู้สูงอายุ'}?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'รับทราบ', onPress: () => dismissCallNurse(alert._id) },
      ]
    );
  };

  return (
    <View style={[styles.callNurseBannerContainer, { top: baseTop + sosOffset }]}>
      {alerts.map((alert) => (
        <View key={String(alert._id)} style={styles.callNurseBanner}>
          <View style={styles.bannerLeft}>
            <View style={[styles.pulseWrapper, { backgroundColor: 'rgba(255,167,38,0.15)' }]}>
              <View style={[styles.pulseDot, { backgroundColor: '#FFA726' }]} />
            </View>
            <View>
              <Text style={styles.bannerTitle}>🔔 ขอความช่วยเหลือ</Text>
              <Text style={styles.bannerSub} numberOfLines={1}>
                {alert.title || 'เรียกพยาบาล'}
                {alert.elderly?.room ? `  •  ห้อง ${alert.elderly.room}` : ''}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: 'white' }]}
            onPress={() => handleAcknowledge(alert)}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark" size={14} color="#FFA726" />
            <Text style={[styles.actionBtnText, { color: '#FFA726' }]}>รับทราบ</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

// ── Navigator ────────────────────────────────────────────────────
export default function NurseTabNavigator() {
  const navigation = useNavigation();

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, size }) => {
            let iconName;
            if (route.name === 'Home') iconName = 'home-outline';
            else if (route.name === 'Schedules') iconName = 'calendar-outline';
            else if (route.name === 'Meds') iconName = 'medkit-outline';
            else if (route.name === 'Chat') iconName = 'chatbubble-outline';
            else if (route.name === 'Profile') iconName = 'person-outline';
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          headerShown: false,
          tabBarActiveTintColor: '#2FA4E7',
          tabBarInactiveTintColor: 'gray',
          tabBarStyle: {
            height: Platform.OS === 'ios' ? 88 : 65,
            paddingBottom: Platform.OS === 'ios' ? 30 : 10,
            paddingTop: 10,
            backgroundColor: '#ffffff',
            borderTopWidth: 1,
            borderTopColor: '#f0f0f0',
          },
          tabBarItemStyle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '500', marginTop: 2 },
        })}
      >
        {/* ✅ ส่ง activeSOS ลงไปให้ HomeScreen ผ่าน initialParams */}
        <Tab.Screen
          name="Home"
          component={NurseHomeScreen}
        />
        <Tab.Screen
          name="Schedules"
          component={SchedulesScreen}
          options={{ tabBarButton: (props) => <SchedulesTabButton {...props} /> }}
        />
        <Tab.Screen
          name="Meds"
          component={MedsScreen}
          options={{ tabBarButton: (props) => <MedsTabButton {...props} /> }}
        />
        <Tab.Screen name="Chat" component={ChatScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 36,
    left: 12, right: 12,
    zIndex: 999, gap: 8,
  },
  sosBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1A1A1A', borderRadius: 16,
    paddingVertical: 12, paddingHorizontal: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 10,
    borderLeftWidth: 4, borderLeftColor: '#D32F2F',
  },
  callNurseBannerContainer: {
    position: 'absolute',
    left: 12, right: 12,
    zIndex: 998, gap: 8,
  },
  callNurseBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1A1A1A', borderRadius: 16,
    paddingVertical: 12, paddingHorizontal: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 9,
    borderLeftWidth: 4, borderLeftColor: '#FFA726',
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  pulseWrapper: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  pulseDot: { width: 12, height: 12, borderRadius: 6 },
  bannerTitle: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  bannerSub: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 2 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, gap: 5, marginLeft: 12,
  },
  actionBtnText: { fontWeight: 'bold', fontSize: 13 },
});
import React, { useEffect, useState, useContext, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../../contexts/AuthContext';
import { HealthCard } from '../../components/Relative/HealthCard';
import { MedItem } from '../../components/Relative/MedItem';
import {
  Bell, Calendar, ClipboardList, LogOut,
  Flame, Utensils, TrendingDown, TrendingUp, Pill,
} from 'lucide-react-native';
import { getHomeSummary, getActivities, getTodayTDEE, getSosStatus } from '../../services/apiClient';
import { SocketContext } from '../../contexts/SocketContext';
import { useFocusEffect } from '@react-navigation/native';
import { API_BASE_URL } from '../../config';

export default function HomeScreen({ navigation }) {
  const { logout } = useContext(AuthContext);
  const [summary, setSummary]         = useState(null);
  const [activities, setActivities]   = useState([]);
  const [tdee, setTdee]               = useState({});
  const [mealSummary, setMealSummary] = useState({});
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [sosAlert, setSosAlert]       = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const socket = useContext(SocketContext);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const [summaryData, activityData, tdeeData] = await Promise.all([
        getHomeSummary(),
        getActivities(),
        getTodayTDEE(),
      ]);
      setSummary(summaryData);
      setActivities(activityData);
      setTdee(tdeeData.tdeeSummary || {});
      setMealSummary(tdeeData.mealSummary || {});

      const elderlyId = summaryData?.profile?.elderlyId || summaryData?.profile?._id;
      if (elderlyId) {
        const sosData = await getSosStatus(elderlyId);
        setSosAlert(sosData?.hasSOS ? sosData.sos : null);
      }

      const notiRes = await fetch(`${API_BASE_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const notiData = await notiRes.json();
      const unread = Array.isArray(notiData) ? notiData.filter(n => !n.isRead).length : 0;
      setUnreadCount(unread);
    } catch (e) {
      console.error('Error loading home data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, []);
  useFocusEffect(useCallback(() => { loadData(); }, []));

  useEffect(() => {
    if (!socket) return;
    socket.on('sosAlert', (data) => { setSosAlert(data); setUnreadCount(p => p + 1); });
    socket.on('sosUpdated', (data) => {
      if (data.status === 'resolved') setSosAlert(null);
      else setSosAlert(data);
    });
    socket.on('newNotification', () => setUnreadCount(p => p + 1));
    return () => {
      socket.off('sosAlert');
      socket.off('sosUpdated');
      socket.off('newNotification');
    };
  }, [socket]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const handleLogout = () => {
    Alert.alert('ออกจากระบบ', 'คุณต้องการออกจากระบบหรือไม่?', [
      { text: 'ยกเลิก', style: 'cancel' },
      {
        text: 'ออกจากระบบ', style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('token');
          await AsyncStorage.removeItem('patientId');
          await AsyncStorage.removeItem('userId');
          logout();
        },
      },
    ]);
  };

  const progressPercent = Math.min(tdee.percentage || 0, 100);
  const isOver = tdee.isOver;

  const getComputedStatus = (timeStr, currentStatus) => {
    const s = currentStatus?.toLowerCase();
    if (s === 'taken' || s === 'completed') return 'Taken';
    if (s === 'missed') return 'Missed';
    
    if (timeStr) {
      const now = new Date();
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const [h, m] = timeStr.split(':').map(Number);
      if (currentMins > (h * 60 + (m || 0))) {
        return 'Missed';
      }
    }
    return currentStatus || 'Pending';
  };

  const augmentedMeds = summary?.meds?.map(m => ({
    ...m,
    computedStatus: getComputedStatus(m.time, m.status)
  })) || [];

  const missedMeds = augmentedMeds.filter(m => m.computedStatus === 'Missed').length;
  const sosColor     = !sosAlert ? '#2ecc71' : sosAlert.status === 'responded' ? '#2ecc71' : '#FF3B30';
  const sosText      = !sosAlert ? 'ปลอดภัย ไม่มีเหตุฉุกเฉิน' : sosAlert.status === 'responded' ? 'พยาบาลรับเรื่องแล้ว' : 'กำลังรอความช่วยเหลือ...';
  const sosBadgeText = !sosAlert ? '✓' : sosAlert.status === 'responded' ? '✓' : '!';

  const MEALS = [
    { key: 'breakfast', label: 'เช้า' },
    { key: 'lunch',     label: 'กลางวัน' },
    { key: 'dinner',    label: 'เย็น' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#5BB8F5' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          style={styles.container}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={'#5BB8F5'} />}
        >
          <View style={styles.headerBlue}>
            <View style={styles.headerTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>Relative</Text>
                <Text style={styles.headerSub}>Family Dashboard</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Alert')}>
                  <Bell size={22} color="#fff" />
                  {unreadCount > 0 && (
                    <View style={styles.bellBadge}>
                      <Text style={styles.bellBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconBtn} onPress={handleLogout}>
                  <LogOut size={22} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.body}>
            {loading ? (
              <ActivityIndicator size="large" color={'#5BB8F5'} style={{ marginTop: 50 }} />
            ) : (
              <>
                <View style={styles.profileCard}>
                  <View style={styles.profileCardLeft}>
                    {summary?.profile?.profileImage ? (
                      <Image source={{ uri: summary.profile.profileImage }} style={styles.profileImage} />
                    ) : (
                      <View style={styles.profilePlaceholder}>
                        <Text style={styles.profileInitial}>{(summary?.profile?.name || 'O').charAt(0)}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.profileCardRight}>
                    <Text style={styles.profileName} numberOfLines={1}>{summary?.profile?.name || 'OldieCare'}</Text>
                    {summary?.profile?.age ? (
                      <Text style={styles.profileAge}>อายุ {summary.profile.age} ปี</Text>
                    ) : null}
                  </View>
                </View>

                <View style={[styles.sosCard, { backgroundColor: sosColor }]}>
                  <View style={styles.sosLeft}>
                    <View style={styles.sosDot} />
                    <View>
                      <Text style={styles.sosTitle}>SOS Status</Text>
                      <Text style={styles.sosSubtitle}>{sosText}</Text>
                    </View>
                  </View>
                  <View style={[styles.sosBadge, { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                    <Text style={styles.sosBadgeText}>{sosBadgeText}</Text>
                  </View>
                </View>

                <View style={styles.tdeeCard}>
                  <View style={styles.tdeeTopRow}>
                    <Flame size={18} color="#ef4444" strokeWidth={1.5} />
                    <Text style={styles.tdeeLabel}>แคลอรี่วันนี้</Text>
                  </View>
                  <View style={styles.tdeeNumberRow}>
                    <Text style={styles.tdeeConsumed}>{tdee.consumed || 0}</Text>
                    <Text style={styles.tdeeDivider}>/</Text>
                    <Text style={styles.tdeeTotal}>{tdee.dailyTDEE || 0}</Text>
                    <Text style={styles.tdeeUnit}>Kcal</Text>
                  </View>
                  <View style={styles.progressBarBg}>
                    <View style={[
                      styles.progressBarFill,
                      {
                        width: `${progressPercent}%`,
                        backgroundColor: isOver ? '#ef4444' : progressPercent > 80 ? '#f59e0b' : '#5BB8F5',
                      }
                    ]} />
                  </View>
                  <View style={styles.remainingRow}>
                    {isOver
                      ? <TrendingUp size={14} color="#ef4444" strokeWidth={1.5} />
                      : <TrendingDown size={14} color={progressPercent > 80 ? '#f59e0b' : '#5BB8F5'} strokeWidth={1.5} />
                    }
                    <Text style={[styles.remainingText, { color: isOver ? '#ef4444' : progressPercent > 80 ? '#f59e0b' : '#5BB8F5' }]}>
                      {isOver
                        ? `เกินไป ${Math.abs(tdee.remaining || 0)} Kcal`
                        : `เหลืออีก ${tdee.remaining || 0} Kcal`}
                    </Text>
                    <Text style={styles.tdeNurseNote}>กำหนดโดยพยาบาล</Text>
                  </View>
                  <View style={styles.tdeeDividerLine} />
                  <View style={styles.mealRow}>
                    {MEALS.map(({ key, label }) => {
                      const done = mealSummary[key];
                      return (
                        <View key={key} style={styles.mealChip}>
                          <View style={[styles.mealChipInner, { backgroundColor: done ? '#dcfce7' : '#f1f5f9' }]}>
                            <Utensils size={14} color={done ? '#16a34a' : '#6b7280'} strokeWidth={done ? 2 : 1.5} />
                          </View>
                          <Text style={[styles.mealLabel, { color: done ? '#16a34a' : '#6b7280' }]}>{label}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.sectionHeader}>
                  <ClipboardList size={22} color="#1e293b" strokeWidth={2} />
                  <Text style={styles.sectionTitle}>Total Daily Energy Expenditure</Text>
                </View>
                <View style={[styles.statsRow, { marginBottom: 24 }]}>
                  <HealthCard label="TDEE" value={String(tdee.dailyTDEE || summary?.calories || 0)} unit="Kcal" />
                </View>

                <View style={styles.sectionHeader}>
                  <Calendar size={22} color="#1e293b" strokeWidth={2} />
                  <Text style={styles.sectionTitle}>กิจกรรมจากพยาบาล</Text>
                </View>
                {activities.length > 0 ? (
                  activities.map((item, index) => {
                    const isPending = item.status === 'Pending';
                    const barColor  = isPending ? '#f59e0b' : '#22c55e';
                    return (
                      <View key={item.id || index} style={styles.activityCard}>
                        <View style={[styles.activityLeftBar, { backgroundColor: barColor }]} />
                        <View style={styles.activityContent}>
                          <View style={styles.activityMain}>
                            <View style={styles.activityTopicRow}>
                              <View style={[styles.activityIconWrap, { backgroundColor: isPending ? '#fef3c7' : '#dcfce7' }]}>
                                <Calendar size={13} color={isPending ? '#d97706' : '#16a34a'} strokeWidth={2} />
                              </View>
                              <Text style={styles.activityTopic}>{item.topic}</Text>
                            </View>
                            <View style={[styles.statusTag, { backgroundColor: isPending ? '#fef3c7' : '#dcfce7', borderWidth: 1, borderColor: isPending ? '#fcd34d' : '#86efac' }]}>
                              <Text style={[styles.statusText, { color: isPending ? '#b45309' : '#15803d' }]}>{item.status}</Text>
                            </View>
                          </View>
                          <Text style={styles.activityTime}>{item.startTime} - {item.endTime}</Text>
                          {item.description ? <Text style={styles.activityDesc}>{item.description}</Text> : null}
                          {item.caloriesBurned > 0 ? (
                            <View style={styles.burnedRow}>
                              <Flame size={13} color="#e67e22" strokeWidth={1.5} />
                              <Text style={styles.activityBurned}>เผาผลาญ {item.caloriesBurned} Kcal</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>ยังไม่มีบันทึกกิจกรรมสำหรับวันนี้</Text>
                  </View>
                )}

                <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                  <Pill size={22} color="#1e293b" strokeWidth={2} />
                  <Text style={styles.sectionTitle}>การรับยา</Text>
                  {missedMeds > 0 && (
                    <View style={{ backgroundColor: '#fee2e2', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 4 }}>
                      <Text style={{ color: '#ef4444', fontSize: 12, fontWeight: '700' }}>พลาด {missedMeds} รายการ</Text>
                    </View>
                  )}
                </View>
                {augmentedMeds.length > 0 ? (
                  augmentedMeds.map((item, index) => (
                    <MedItem key={index} name={item.name} time={item.time} status={item.computedStatus} quantity={item.quantity} unit={item.unit} />
                  ))
                ) : (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>ไม่มีรายการยาสำหรับวันนี้</Text>
                  </View>
                )}

                <View style={{ height: 30 }} />
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#f5f5f5' },
  headerBlue:         { backgroundColor: '#5BB8F5', paddingHorizontal: 22, paddingTop: 16, paddingBottom: 32 },
  headerTopRow:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle:        { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: 0.2 },
  headerSub:          { fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '400', marginTop: 3, letterSpacing: 0.3 },
  iconBtn:            { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  bellBadge:          { position: 'absolute', top: -4, right: -4, backgroundColor: '#FF3B30', minWidth: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#5BB8F5' },
  bellBadgeText:      { color: '#fff', fontSize: 9, fontWeight: '800' },
  profileCard:        { backgroundColor: '#fff', borderRadius: 20, padding: 18, marginBottom: 16, flexDirection: 'row', alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12 },
  profileCardLeft:    { marginRight: 16 },
  profileCardRight:   { flex: 1 },
  profileImage:       { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: '#e0f2fe' },
  profilePlaceholder: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#5BB8F522', alignItems: 'center', justifyContent: 'center' },
  profileInitial:     { fontSize: 28, fontWeight: '800', color: '#5BB8F5' },
  profileName:        { fontSize: 19, fontWeight: '800', color: '#0f172a', marginBottom: 4, letterSpacing: 0.1 },
  profileAge:         { fontSize: 14, color: '#475569', fontWeight: '400', letterSpacing: 0.1 },
  body:               { padding: 16, marginTop: -18, backgroundColor: '#f5f5f5', borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  sectionHeader:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle:       { fontSize: 17, fontWeight: '700', color: '#0f172a', letterSpacing: 0.1 },
  statsRow:           { flexDirection: 'row', gap: 12 },
  tdeeCard:           { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 20, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10 },
  tdeeTopRow:         { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  tdeeLabel:          { fontSize: 15, color: '#0f172a', fontWeight: '700', letterSpacing: 0.2 },
  tdeeNumberRow:      { flexDirection: 'row', alignItems: 'flex-end', gap: 3, marginBottom: 14 },
  tdeeConsumed:       { fontSize: 42, fontWeight: '800', color: '#0f172a', lineHeight: 46, letterSpacing: -1 },
  tdeeDivider:        { fontSize: 26, color: '#cbd5e1', fontWeight: '300', marginBottom: 5 },
  tdeeTotal:          { fontSize: 22, color: '#94a3b8', fontWeight: '500', marginBottom: 3, letterSpacing: -0.5 },
  tdeeUnit:           { fontSize: 13, color: '#94a3b8', fontWeight: '400', marginBottom: 5 },
  progressBarBg:      { height: 12, backgroundColor: '#e2e8f0', borderRadius: 6, overflow: 'hidden', marginBottom: 10 },
  progressBarFill:    { height: '100%', borderRadius: 6 },
  remainingRow:       { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 16 },
  remainingText:      { fontSize: 13, fontWeight: '600', flex: 1, letterSpacing: 0.1 },
  tdeNurseNote:       { fontSize: 11, color: '#94a3b8', fontWeight: '400' },
  tdeeDividerLine:    { height: 1, backgroundColor: '#f1f5f9', marginBottom: 14 },
  mealRow:            { flexDirection: 'row', justifyContent: 'space-around' },
  mealChip:           { alignItems: 'center', gap: 5 },
  mealChipInner:      { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  mealLabel:          { fontSize: 12, fontWeight: '600', letterSpacing: 0.2 },
  activityCard:       { backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, flexDirection: 'row', overflow: 'hidden' },
  activityLeftBar:    { width: 5 },
  activityContent:    { flex: 1, padding: 16 },
  activityMain:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  activityTopicRow:   { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, marginRight: 8 },
  activityIconWrap:   { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  activityTopic:      { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1, lineHeight: 20 },
  activityTime:       { fontSize: 13, color: '#5BB8F5', fontWeight: '600', marginBottom: 4, letterSpacing: 0.1 },
  activityDesc:       { fontSize: 13, color: '#475569', lineHeight: 20, marginTop: 2 },
  burnedRow:          { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  activityBurned:     { fontSize: 13, color: '#e67e22', fontWeight: '600' },
  statusTag:          { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText:         { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  emptyBox:           { padding: 24, alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, borderStyle: 'dashed', borderWidth: 1, borderColor: '#e2e8f0' },
  emptyText:          { color: '#94a3b8', fontSize: 14, fontWeight: '500' },
  sosCard:            { borderRadius: 16, padding: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 6, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8 },
  sosLeft:            { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  sosDot:             { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.9)' },
  sosTitle:           { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.2 },
  sosSubtitle:        { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2, fontWeight: '400' },
  sosBadge:           { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  sosBadgeText:       { color: '#fff', fontWeight: '900', fontSize: 17 },
});
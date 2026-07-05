import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { getNotifications, markNotificationRead } from '../../services/apiClient';
import { useFocusEffect } from '@react-navigation/native';
import { Pill, Dumbbell, Utensils, Bell, ChevronRight, AlertOctagon, MessageCircle } from 'lucide-react-native';

const NOTI_CONFIG = {
  medication: { Icon: Pill,          color: '#5BB8F5', bg: '#e0f2fe' },
  activity:   { Icon: Dumbbell,      color: '#34d399', bg: '#dcfce7' },
  meal:       { Icon: Utensils,      color: '#f59e0b', bg: '#fef3c7' },
  sos:        { Icon: AlertOctagon,  color: '#f87171', bg: '#fee2e2' },
  chat:       { Icon: MessageCircle, color: '#a78bfa', bg: '#ede9fe' },
  default:    { Icon: Bell,          color: '#5BB8F5', bg: '#e0f2fe' },
};

function timeAgo(isoDate) {
  if (!isoDate) return '';
  const diff = Date.now() - new Date(isoDate).getTime();
  const min = Math.floor(diff / 60000);
  const hr  = Math.floor(min / 60);
  if (min < 1)  return 'เมื่อกี้';
  if (min < 60) return `${min} นาทีที่แล้ว`;
  if (hr < 24)  return `${hr} ชั่วโมงที่แล้ว`;
  return new Date(isoDate).toLocaleDateString('th-TH');
}

export default function AlertScreen({ navigation }) {
  const [items, setItems]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const hasFetched = useRef(false);

  const loadNotifications = useCallback(async (force = false) => {
    if (hasFetched.current && !force) return;
    try {
      setLoading(true);
      const { notifications = [], unreadCount = 0 } = await getNotifications();
      setItems(notifications);
      setUnreadCount(unreadCount);
      hasFetched.current = true;
    } catch (e) {
      console.error('loadNotifications:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadNotifications(); }, []);

  useFocusEffect(useCallback(() => {
    loadNotifications(false);
  }, [loadNotifications]));

  const handlePress = async (item) => {
    if (!item.isRead) {
      await markNotificationRead(item._id);
      setItems(prev => prev.map(n => n._id === item._id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    if (item.date) {
      navigation.navigate('Report', { screen: 'ReportMain', params: { selectedDate: item.date } });
    }
  };

  const renderItem = ({ item }) => {
    const cfg = NOTI_CONFIG[item.type] || NOTI_CONFIG.default;
    const { Icon, color, bg } = cfg;
    const unread = !item.isRead;
    return (
      <TouchableOpacity style={[s.card, unread && s.cardUnread]} onPress={() => handlePress(item)} activeOpacity={0.75}>
        <View style={[s.iconWrap, { backgroundColor: bg }]}>
          <Icon size={20} color={color} strokeWidth={2} />
        </View>
        <View style={s.content}>
          <Text style={[s.title, unread && s.titleUnread]} numberOfLines={1}>{item.title}</Text>
          <Text style={s.msg} numberOfLines={2}>{item.message}</Text>
          <Text style={s.time}>{timeAgo(item.createdAt || item.date)}</Text>
        </View>
        <View style={s.right}>
          {unread && <View style={[s.unreadDot, { backgroundColor: color }]} />}
          <ChevronRight size={16} color="#90caf9" strokeWidth={2} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>การแจ้งเตือน</Text>
          <Text style={s.headerSub}>{unreadCount > 0 ? `ยังไม่ได้อ่าน ${unreadCount} รายการ` : 'อ่านทั้งหมดแล้ว'}</Text>
        </View>
        {unreadCount > 0 && <View style={s.badge}><Text style={s.badgeText}>{unreadCount}</Text></View>}
      </View>
      {loading ? (
        <ActivityIndicator color="#5BB8F5" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id || String(Math.random())}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Bell size={40} color="#b3d9f7" strokeWidth={1.5} />
              <Text style={s.emptyText}>ไม่มีการแจ้งเตือน</Text>
            </View>
          }
          renderItem={renderItem}
          onRefresh={() => loadNotifications(true)}
          refreshing={loading}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingTop: 4 },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1a3a5c', letterSpacing: 0.1 },
  headerSub:   { fontSize: 13, color: '#90caf9', fontWeight: '400', marginTop: 3 },
  badge:       { backgroundColor: '#5BB8F5', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText:   { color: '#fff', fontSize: 13, fontWeight: '800' },
  card:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 10, elevation: 2, shadowColor: '#5BB8F5', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 8, borderWidth: 1.5, borderColor: '#ffffff' },
  cardUnread:  { backgroundColor: '#f8fbff', borderColor: '#bae6fd' },
  iconWrap:    { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  content:     { flex: 1 },
  title:       { fontSize: 14, fontWeight: '600', color: '#64748b', lineHeight: 20 },
  titleUnread: { color: '#1a3a5c', fontWeight: '800' },
  msg:         { fontSize: 13, color: '#94a3b8', marginTop: 3, lineHeight: 18 },
  time:        { fontSize: 11, color: '#90caf9', marginTop: 5, fontWeight: '500' },
  right:       { alignItems: 'center', gap: 6, marginLeft: 8 },
  unreadDot:   { width: 8, height: 8, borderRadius: 4 },
  emptyWrap:   { alignItems: 'center', marginTop: 80, gap: 12 },
  emptyText:   { color: '#90caf9', fontSize: 14, fontWeight: '500' },
});
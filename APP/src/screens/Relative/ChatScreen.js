import React, { useCallback, useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Image } from 'react-native';
import { getChatContacts, startChatRoom, getCurrentUserId } from '../../services/apiClient';
import { useFocusEffect } from '@react-navigation/native';
import { SocketContext } from '../../contexts/SocketContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ROLE_LABEL = { nurse: 'พยาบาล', relative: 'ญาติ', admin: 'Admin', elderly: 'ผู้สูงอายุ' };
const ROLE_ABBR  = { nurse: 'N', relative: 'ญ', admin: 'A', elderly: 'ผ' };
const ROLE_COLOR = { nurse: '#5BB8F5', relative: '#f59e0b', admin: '#8b5cf6', default: '#64748b' };
const STORAGE_KEY = 'chat_unread_map';

function formatLastTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs  = now - d;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr  = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);
  if (diffMin < 1)   return 'เมื่อกี้';
  if (diffMin < 60)  return `${diffMin} นาทีที่แล้ว`;
  if (diffHr  < 24)  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  if (diffDay === 1) return 'เมื่อวาน';
  if (diffDay < 7)   return d.toLocaleDateString('th-TH', { weekday: 'short' });
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
}

export default function ChatScreen({ navigation }) {
  const [contacts, setContacts]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [starting, setStarting]     = useState(null);
  const [error, setError]           = useState(null);
  const [unreadMap, setUnreadMap]   = useState({});
  const socket = useContext(SocketContext);

  // โหลด unread จาก AsyncStorage ตอนเปิดแอป
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => {
      if (val) setUnreadMap(JSON.parse(val));
    });
  }, []);

  // save ทุกครั้งที่ unreadMap เปลี่ยน
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(unreadMap));
  }, [unreadMap]);

  const fetchContacts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      setError(null);
      const data = await getChatContacts();
      setContacts(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchContacts(); }, [fetchContacts]));

  useEffect(() => {
    if (!socket) return;
    const myId = getCurrentUserId();
    const handler = (msg) => {
      if (String(msg.senderId) === String(myId)) return;
      const sid = String(msg.senderId);
      setUnreadMap(prev => ({ ...prev, [sid]: (prev[sid] || 0) + 1 }));
      setContacts(prev => prev.map(c =>
        String(c.id) === sid ? { ...c, lastMessage: msg.text, updatedAt: msg.createdAt } : c
      ));
    };
    socket.on('newMessage', handler);
    return () => socket.off('newMessage', handler);
  }, [socket]);

  const handleStartChat = async (contact) => {
    setUnreadMap(prev => { const n = { ...prev }; delete n[String(contact.id)]; return n; });
    try {
      setStarting(String(contact.id));
      const room = await startChatRoom(String(contact.id), contact.userModel || 'User');
      navigation.navigate('ChatDetail', { name: contact.name || 'Unknown', role: contact.role || '', threadId: String(room._id) });
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(null);
    }
  };

  const renderItem = ({ item }) => {
    const displayName = item.name || item.username || 'Unknown';
    const roleLabel   = ROLE_LABEL[item.role] || item.role || '';
    const roleColor   = ROLE_COLOR[item.role] || ROLE_COLOR.default;
    const isLoading   = starting === String(item.id);
    const unread      = unreadMap[String(item.id)] || 0;
    const hasUnread   = unread > 0;

    return (
      <TouchableOpacity style={s.contactItem} onPress={() => handleStartChat(item)} disabled={!!starting} activeOpacity={0.7}>
        {/* Avatar */}
        <View style={s.avatarWrap}>
          {item.profileImage ? (
            <Image source={{ uri: item.profileImage }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, s.avatarFallback, { backgroundColor: roleColor + '18' }]}>
              {isLoading
                ? <ActivityIndicator size="small" color={roleColor} />
                : <Text style={[s.avatarText, { color: roleColor }]}>{displayName.charAt(0).toUpperCase()}</Text>}
            </View>
          )}
          <View style={[s.roleBadge, { backgroundColor: roleColor }]}>
            <Text style={s.roleBadgeText}>{ROLE_ABBR[item.role] || roleLabel.charAt(0)}</Text>
          </View>
          {hasUnread && <View style={s.avatarDot} />}
        </View>

        {/* Content */}
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}>
            <Text style={[s.nameText, hasUnread && s.nameUnread]} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={[s.timeText, hasUnread && s.timeUnread]}>
              {item.updatedAt ? formatLastTime(item.updatedAt) : ''}
            </Text>
          </View>
          <View style={s.lastRow}>
            <Text
              style={[s.lastMsg, hasUnread && s.lastMsgUnread]}
              numberOfLines={1}
            >
              {item.lastMessage || roleLabel}
            </Text>
            {/* จุดสีฟ้าแบบ Messenger */}
            {hasUnread && <View style={s.blueDot} />}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#5BB8F5" /></View>;

  return (
    <View style={s.container}>
      {error && <View style={s.errorBanner}><Text style={s.errorText}>{error}</Text></View>}
      <FlatList
        data={contacts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchContacts(true)} tintColor="#5BB8F5" />}
        ListEmptyComponent={<View style={s.center}><Text style={s.emptyText}>ไม่พบรายชื่อ</Text></View>}
        ItemSeparatorComponent={() => <View style={s.separator} />}
        contentContainerStyle={contacts.length === 0 ? { flex: 1 } : { paddingBottom: 20 }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#f5f5f5' },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  errorBanner:    { backgroundColor: '#fef2f2', paddingHorizontal: 16, paddingVertical: 10 },
  errorText:      { color: '#dc2626', fontSize: 13 },
  contactItem:    { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#fff', alignItems: 'center' },
  separator:      { height: 1, backgroundColor: '#f5f5f5', marginLeft: 82 },
  avatarWrap:     { position: 'relative', marginRight: 14 },
  avatar:         { width: 52, height: 52, borderRadius: 26 },
  avatarFallback: { justifyContent: 'center', alignItems: 'center' },
  avatarText:     { fontSize: 20, fontWeight: '800' },
  roleBadge:      { position: 'absolute', bottom: 0, right: -2, width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  roleBadgeText:  { fontSize: 9, fontWeight: '800', color: '#fff' },

  nameRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  nameText:       { fontSize: 15, fontWeight: '500', color: '#64748b', flex: 1, marginRight: 8 },
  nameUnread:     { fontWeight: '800', color: '#0f172a' },
  timeText:       { fontSize: 11, color: '#90caf9' },
  timeUnread:     { color: '#5BB8F5', fontWeight: '600' },

  lastRow:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lastMsg:        { fontSize: 13, color: '#94a3b8', flex: 1, marginRight: 8 },
  lastMsgUnread:  { color: '#334155', fontWeight: '700' },

  // จุดสีฟ้าแบบ Messenger
  blueDot:        { width: 12, height: 12, borderRadius: 6, backgroundColor: '#5BB8F5' },
  avatarDot:      { position: 'absolute', top: 0, right: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#5BB8F5', borderWidth: 2, borderColor: '#fff' },

  emptyText:      { fontSize: 16, fontWeight: '600', color: '#90caf9' },
});
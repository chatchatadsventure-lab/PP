// src/screens/nurse/Chat/ChatScreen.js
import React, { useState, useCallback } from 'react';
import {
    View, Text, FlatList, StyleSheet, TouchableOpacity,
    Image, ActivityIndicator, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getChatUsers, createOrGetRoom, getChatRooms } from '../../../services/apiClient';

const ROLE_LABEL = { nurse: 'Nurse', relative: 'Relative', admin: 'Admin', elderly: 'Elderly' };
const ROLE_COLOR = { nurse: '#2FA4E7', relative: '#66BB6A', admin: '#AB47BC', elderly: '#FF7043' };

const Avatar = ({ uri, name, size = 54 }) => {
    const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    if (uri) {
        return <Image source={{ uri }} style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} />;
    }
    return (
        <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={styles.avatarInitials}>{initials}</Text>
        </View>
    );
};

const formatLastTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'เมื่อวาน';
    if (diffDays < 7) return `${diffDays} วันที่แล้ว`;
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
};

export default function ChatScreen({ navigation }) {
    const [users, setUsers]       = useState([]);
    const [loading, setLoading]   = useState(true);
    const [myUserId, setMyUserId] = useState(null);
    const [opening, setOpening]   = useState(null); // id ที่กำลัง open

    const load = async () => {
        try {
            setLoading(true);
            const [data, uid] = await Promise.all([
                getChatUsers(),
                AsyncStorage.getItem('userId'),
            ]);
            setMyUserId(uid);

            // ดึง rooms เพื่อเอา lastMessage + lastMessageAt
            let roomMap = {};
            try {
                const rooms = await getChatRooms();
                rooms.forEach(room => {
                    // participants[].userId คือ user ID จริง
                    const other = room.participants?.find(p => String(p.userId) !== uid);
                    const key = String(other?.userId || '');
                    if (key && key !== 'undefined') {
                        roomMap[key] = {
                            // lastMessage เป็น string ตรงๆ
                            lastMessage: typeof room.lastMessage === 'string' ? room.lastMessage : room.lastMessage?.text || '',
                            lastMessageAt: room.updatedAt || '',
                        };
                    }
                });
            } catch (e) { console.warn('getChatRooms error:', e.message); }

            const merged = data.map(u => ({
                ...u,
                lastMessage: roomMap[String(u.id)]?.lastMessage || '',
                lastMessageAt: roomMap[String(u.id)]?.lastMessageAt || '',
            }));
            setUsers(merged);
        } catch (e) {
            console.warn('ChatScreen load error:', e.message);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(useCallback(() => { load(); }, []));

    const openChat = async (user) => {
        try {
            setOpening(user.id);
            const room = await createOrGetRoom(user.id, user.userModel || 'User');
            navigation.navigate('ChatDetail', {
                roomId: room._id,
                name: user.name,
                avatar: user.profileImage || null,
                role: user.role,
            });
        } catch (e) {
            console.warn('openChat error:', e.message);
        } finally {
            setOpening(null);
        }
    };

    const renderItem = ({ item }) => {
        const isOpening = opening === item.id;
        const roleColor = ROLE_COLOR[item.role] || '#999';
        return (
            <TouchableOpacity
                style={styles.userItem}
                onPress={() => openChat(item)}
                activeOpacity={0.7}
                disabled={!!opening}
            >
                <Avatar uri={item.profileImage} name={item.name} />
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.name}</Text>
                    <Text style={styles.lastMsg} numberOfLines={1}>
                        {item.lastMessage || ROLE_LABEL[item.role] || item.role}
                    </Text>
                </View>
                {isOpening
                    ? <ActivityIndicator size="small" color="#2FA4E7" />
                    : <Text style={styles.lastTime}>{formatLastTime(item.lastMessageAt)}</Text>
                }
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Chat</Text>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#2FA4E7" />
                </View>
            ) : users.length === 0 ? (
                <View style={styles.center}>
                    <Ionicons name="chatbubble-outline" size={48} color="#CCC" />
                    <Text style={styles.emptyText}>ไม่มีรายชื่อสำหรับแชท</Text>
                </View>
            ) : (
                <FlatList
                    data={users}
                    keyExtractor={item => String(item.id)}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listPadding}
                    ItemSeparatorComponent={() => <View style={styles.separator} />}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 44,
        paddingBottom: 24, paddingHorizontal: 24,
        backgroundColor: '#5DBCFC',
        borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: 'white', textAlign: 'center' },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
    emptyText: { fontSize: 15, color: '#AAA' },

    listPadding: { paddingVertical: 8 },
    separator: { height: 1, backgroundColor: '#F5F5F5', marginLeft: 88 },

    userItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 14,
        backgroundColor: 'white',
    },
    avatar: { backgroundColor: '#E3F2FD' },
    avatarFallback: {
        backgroundColor: '#2FA4E7',
        justifyContent: 'center', alignItems: 'center',
    },
    avatarInitials: { color: 'white', fontWeight: 'bold', fontSize: 18 },

    userInfo: { flex: 1, marginLeft: 14 },
    userName: { fontSize: 16, fontWeight: '600', color: '#222', marginBottom: 4 },
    lastMsg: { fontSize: 13, color: '#AAA', marginTop: 2 },
    lastTime: { fontSize: 12, color: '#2FA4E7', fontWeight: '500', marginLeft: 8 },
});
// src/screens/nurse/Notifications/NotificationScreen.js
import React, { useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useNotificationSocket } from '../../../hooks/nurse/useNotificationSocket';

const TYPE_STYLE = {
    call_caregiver: { icon: 'hand-left-outline',     color: '#FF9800', label: 'เรียกพยาบาล' },
    emergency:      { icon: 'warning-outline',        color: '#F44336', label: 'ฉุกเฉิน'     },
    sos:            { icon: 'alert-circle-outline',   color: '#D32F2F', label: 'SOS'          },
    medication:     { icon: 'medkit-outline',         color: '#2FA4E7', label: 'ยา'           },
    activity:       { icon: 'calendar-outline',       color: '#4CAF50', label: 'กิจกรรม'     },
    meal:           { icon: 'restaurant-outline',     color: '#FF9800', label: 'มื้ออาหาร'   },
    care_report:    { icon: 'document-text-outline',  color: '#9C27B0', label: 'รายงาน'      },
};

const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffMin < 1)  return 'เมื่อกี้';
    if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
    if (diffHr < 24)  return `${diffHr} ชั่วโมงที่แล้ว`;
    return `${diffDay} วันที่แล้ว`;
};

export default function NotificationScreen({ navigation }) {
    const { notifications, unreadCount, markAsRead, markAllAsRead, loadNotifications } = useNotificationSocket();

    useFocusEffect(useCallback(() => {
        loadNotifications();
    }, []));

    const handlePress = async (item) => {
        if (!item.isRead) await markAsRead(item._id);

        // Navigate ตาม type
        if (item.type === 'call_caregiver' || item.type === 'sos' || item.type === 'emergency') {
            navigation.navigate('Emergency');
        } else if (item.type === 'care_report') {
            navigation.navigate('CareReport');
        }
    };

    const renderItem = ({ item }) => {
        const typeStyle = TYPE_STYLE[item.type] || { icon: 'notifications-outline', color: '#999', label: 'แจ้งเตือน' };
        return (
            <TouchableOpacity
                style={[styles.item, !item.isRead && styles.itemUnread]}
                onPress={() => handlePress(item)}
                activeOpacity={0.7}
            >
                <View style={[styles.iconBg, { backgroundColor: typeStyle.color + '18' }]}>
                    <Ionicons name={typeStyle.icon} size={22} color={typeStyle.color} />
                </View>
                <View style={styles.itemContent}>
                    <View style={styles.itemTop}>
                        <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.itemTime}>{formatTime(item.date)}</Text>
                    </View>
                    <Text style={styles.itemMsg} numberOfLines={2}>{item.message}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: typeStyle.color + '15' }]}>
                        <Text style={[styles.typeText, { color: typeStyle.color }]}>{typeStyle.label}</Text>
                    </View>
                </View>
                {!item.isRead && <View style={styles.dot} />}
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>การแจ้งเตือน</Text>
                    {unreadCount > 0 && (
                        <Text style={styles.headerSub}>{unreadCount} รายการที่ยังไม่ได้อ่าน</Text>
                    )}
                </View>
                {unreadCount > 0 && (
                    <TouchableOpacity onPress={markAllAsRead} style={styles.readAllBtn}>
                        <Text style={styles.readAllText}>อ่านทั้งหมด</Text>
                    </TouchableOpacity>
                )}
            </View>

            <FlatList
                data={notifications}
                keyExtractor={item => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="notifications-off-outline" size={48} color="#DDD" />
                        <Text style={styles.emptyText}>ไม่มีการแจ้งเตือน</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container:    { flex: 1, backgroundColor: '#F9FAFB' },
    header:       {
        backgroundColor: '#2FA4E7',
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 56 : 40,
        paddingBottom: 16,
        gap: 12,
    },
    backBtn:      { padding: 4 },
    headerTitle:  { fontSize: 20, fontWeight: 'bold', color: 'white' },
    headerSub:    { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    readAllBtn:   { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12 },
    readAllText:  { color: 'white', fontSize: 12, fontWeight: '600' },

    listContent:  { paddingVertical: 8 },
    separator:    { height: 1, backgroundColor: '#F0F0F0', marginLeft: 76 },

    item:         { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: 'white' },
    itemUnread:   { backgroundColor: '#F0F9FF' },
    iconBg:       { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    itemContent:  { flex: 1 },
    itemTop:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    itemTitle:    { fontSize: 14, fontWeight: '700', color: '#1A1A2E', flex: 1, marginRight: 8 },
    itemTime:     { fontSize: 11, color: '#AAA' },
    itemMsg:      { fontSize: 13, color: '#666', lineHeight: 18, marginBottom: 6 },
    typeBadge:    { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    typeText:     { fontSize: 11, fontWeight: '600' },
    dot:          { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2FA4E7', marginLeft: 8 },

    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100, gap: 12 },
    emptyText:    { fontSize: 15, color: '#BBB' },
});
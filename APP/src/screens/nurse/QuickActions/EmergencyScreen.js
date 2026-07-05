// src/screens/nurse/QuickActions/EmergencyScreen.js
import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    View, Text, StyleSheet, TouchableOpacity,
    ScrollView, Platform, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getActiveSOS, respondSOS, resolveSOS, getSOSHistory, getCallNurseHistory } from '../../../services/apiClient';

export default function EmergencyScreen({ navigation }) {
    const [sosList, setSosList] = useState([]);
    const [sosHistory, setSosHistory] = useState([]);
    const [callHistory, setCallHistory] = useState([]);
    const [activeTab, setActiveTab] = useState('active'); // 'active' | 'history' | 'call'
    const [loading, setLoading] = useState(true);

    const loadSOS = async () => {
        try {
            const [active, history, calls] = await Promise.all([
                getActiveSOS(),
                getSOSHistory(),
                getCallNurseHistory(),
            ]);
            // ✅ dedup ด้วย _id กันการแสดงซ้ำ
            const seen = new Set();
            const uniqueActive = (active || []).filter(s => {
                const id = String(s._id);
                if (seen.has(id)) return false;
                seen.add(id);
                return true;
            });
            setSosList(uniqueActive);
            setSosHistory(history || []);
            setCallHistory(calls || []);
        } catch (e) {
            console.error("Load SOS Error:", e);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(useCallback(() => { loadSOS(); }, []));

    const handleRespond = (sos) => {
        Alert.alert("ยืนยันการรับเรื่อง", `รับเรื่อง SOS ของ ${sos.elderly?.userId?.name || 'ผู้สูงอายุ'}?`, [
            { text: "ยกเลิก", style: "cancel" },
            {
                text: "รับเรื่อง",
                onPress: async () => {
                    try { await respondSOS(sos._id); loadSOS(); }
                    catch (e) { Alert.alert("Error", "ไม่สามารถรับเรื่องได้"); }
                }
            }
        ]);
    };

    const handleResolve = (sos) => {
        Alert.alert("ปิด SOS", "ต้องการปิด SOS นี้ใช่หรือไม่?", [
            { text: "ยกเลิก", style: "cancel" },
            {
                text: "ปิด SOS", style: "destructive",
                onPress: async () => {
                    try { await resolveSOS(sos._id); loadSOS(); }
                    catch (e) { Alert.alert("Error", "ไม่สามารถปิด SOS ได้"); }
                }
            }
        ]);
    };

    // ── Active / Responding Card ─────────────────────────────────────
    const EmergencyCard = ({ item }) => {
        const isActive = item.status === 'active';
        const elderName = item.elderly?.userId?.name || 'ผู้สูงอายุ';
        const room = item.elderly?.room || '-';
        const time = new Date(item.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

        return (
            <View style={[styles.card, !isActive && styles.respondingCard]}>
                <View style={[styles.cardHeader, !isActive && styles.respondingHeader]}>
                    <View style={styles.headerStatus}>
                        <View style={styles.statusDot} />
                        <Text style={styles.headerLabel}>{isActive ? 'ACTIVE' : 'RESPONDING'}</Text>
                    </View>
                    <Text style={styles.timeLabel}>{time}</Text>
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.profileRow}>
                        <View style={styles.avatar}>
                            <Ionicons name="person" size={30} color="#D32F2F" />
                        </View>
                        <View style={styles.info}>
                            <Text style={styles.name}>{elderName}</Text>
                            <View style={styles.locationRow}>
                                <Ionicons name="location" size={14} color="#F44336" />
                                <Text style={styles.roomText}>{room}</Text>
                            </View>
                            <View style={[styles.statusBadge, !isActive && styles.statusBadgeYellow]}>
                                <Ionicons name="warning" size={14} color={isActive ? "#F44336" : "#FF9800"} />
                                <Text style={[styles.statusText, !isActive && styles.statusTextYellow]}>
                                    {isActive ? 'ต้องการความช่วยเหลือ' : 'กำลังดำเนินการ'}
                                </Text>
                            </View>
                        </View>
                    </View>
                    {isActive ? (
                        <TouchableOpacity style={styles.respondBtn} onPress={() => handleRespond(item)}>
                            <Ionicons name="hand-right" size={20} color="white" />
                            <Text style={styles.respondBtnText}>Respond Now</Text>
                        </TouchableOpacity>
                    ) : (
                        <>
                            <View style={styles.responderBox}>
                                <Ionicons name="person" size={16} color="#FF9800" />
                                <Text style={[styles.responderText, { marginLeft: 8 }]}>กำลังดำเนินการ</Text>
                            </View>
                            <TouchableOpacity style={[styles.respondBtn, { backgroundColor: '#4CAF50' }]} onPress={() => handleResolve(item)}>
                                <Ionicons name="checkmark-circle" size={20} color="white" />
                                <Text style={styles.respondBtnText}>ปิด SOS</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        );
    };

    // ── SOS History Card ─────────────────────────────────────────────
    const HistoryCard = ({ item }) => {
        const elderName = item.elderly?.userId?.name || 'ผู้สูงอายุ';
        const room = item.elderly?.room || '-';
        const date = new Date(item.createdAt).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
        const time = new Date(item.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
        const resolvedTime = item.resolvedAt
            ? new Date(item.resolvedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
            : '-';

        return (
            <View style={styles.historyCard}>
                <View style={styles.historyHeader}>
                    <View style={styles.headerStatus}>
                        <Ionicons name="checkmark-circle" size={14} color="white" />
                        <Text style={styles.headerLabel}>RESOLVED</Text>
                    </View>
                    <Text style={styles.timeLabel}>{date}</Text>
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.profileRow}>
                        <View style={styles.avatarGray}>
                            <Ionicons name="person" size={28} color="#999" />
                        </View>
                        <View style={styles.info}>
                            <Text style={styles.name}>{elderName}</Text>
                            <View style={styles.locationRow}>
                                <Ionicons name="location" size={14} color="#999" />
                                <Text style={styles.roomText}>{room}</Text>
                            </View>
                        </View>
                    </View>
                    <View style={styles.historyTimeRow}>
                        <View style={styles.historyTimeItem}>
                            <Ionicons name="alert-circle-outline" size={14} color="#D32F2F" />
                            <Text style={styles.historyTimeLabel}>เกิดเหตุ</Text>
                            <Text style={styles.historyTimeValue}>{time}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={16} color="#ccc" />
                        <View style={styles.historyTimeItem}>
                            <Ionicons name="checkmark-circle-outline" size={14} color="#4CAF50" />
                            <Text style={styles.historyTimeLabel}>ปิดเรื่อง</Text>
                            <Text style={styles.historyTimeValue}>{resolvedTime}</Text>
                        </View>
                    </View>
                </View>
            </View>
        );
    };

    // ── Call Nurse History Card ───────────────────────────────────────
    const CallHistoryCard = ({ item }) => {
        const elderName = item.elderly?.userId?.name || 'ผู้สูงอายุ';
        const room = item.elderly?.room || '-';
        const date = new Date(item.date || item.createdAt).toLocaleDateString('th-TH', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
        const time = new Date(item.date || item.createdAt).toLocaleTimeString('th-TH', {
            hour: '2-digit', minute: '2-digit'
        });

        return (
            <View style={styles.callCard}>
                {/* Header เหลือง */}
                <View style={styles.callHeader}>
                    <View style={styles.headerStatus}>
                        <Ionicons name="hand-right" size={14} color="white" />
                        <Text style={styles.headerLabel}>CALL NURSE</Text>
                    </View>
                    <Text style={styles.timeLabel}>{date}</Text>
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.profileRow}>
                        <View style={styles.avatarYellow}>
                            <Ionicons name="person" size={28} color="#FFA726" />
                        </View>
                        <View style={styles.info}>
                            <Text style={styles.name}>{elderName}</Text>
                            <View style={styles.locationRow}>
                                <Ionicons name="location" size={14} color="#FFA726" />
                                <Text style={styles.roomText}>{room}</Text>
                            </View>
                            <View style={styles.callMsgBox}>
                                <Ionicons name="chatbubble-ellipses-outline" size={13} color="#FFA726" />
                                <Text style={styles.callMsgText} numberOfLines={2}>
                                    {item.message || 'ขอความช่วยเหลือ'}
                                </Text>
                            </View>
                        </View>
                    </View>
                    {/* เวลาที่เรียก */}
                    <View style={styles.callTimeRow}>
                        <Ionicons name="time-outline" size={14} color="#FFA726" />
                        <Text style={styles.callTimeText}>เรียกเมื่อ {time} น.</Text>
                        {item.isRead && (
                            <View style={styles.readBadge}>
                                <Ionicons name="checkmark-done" size={12} color="#4CAF50" />
                                <Text style={styles.readText}>รับทราบแล้ว</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Emergency Alerts</Text>
                <Text style={styles.headerSub}>{sosList.length} Active Emergencies</Text>
            </View>

            {/* Banner */}
            <View style={styles.banner}>
                <View style={styles.bannerIcon}>
                    <Ionicons name="alert-circle" size={20} color="#F44336" />
                </View>
                <Text style={styles.bannerText}>Immediate attention required for critical alerts</Text>
            </View>

            {/* Tabs — 3 tabs */}
            <View style={styles.tabRow}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'active' && styles.activeTab]}
                    onPress={() => setActiveTab('active')}
                >
                    <Ionicons name="warning" size={14} color={activeTab === 'active' ? '#D32F2F' : '#999'} />
                    <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
                        Active ({sosList.length})
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tab, activeTab === 'history' && styles.activeTab]}
                    onPress={() => setActiveTab('history')}
                >
                    <Ionicons name="time" size={14} color={activeTab === 'history' ? '#D32F2F' : '#999'} />
                    <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
                        SOS ({sosHistory.length})
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tab, activeTab === 'call' && styles.activeTabCall]}
                    onPress={() => setActiveTab('call')}
                >
                    <Ionicons name="hand-right" size={14} color={activeTab === 'call' ? '#FFA726' : '#999'} />
                    <Text style={[styles.tabText, activeTab === 'call' && styles.activeTabCallText]}>
                        Call ({callHistory.length})
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {activeTab === 'active' && (
                    sosList.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
                            <Text style={styles.emptyText}>ไม่มีเหตุฉุกเฉินในขณะนี้</Text>
                        </View>
                    ) : sosList.map((item) => <EmergencyCard key={String(item._id)} item={item} />)
                )}

                {activeTab === 'history' && (
                    sosHistory.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="time-outline" size={60} color="#ccc" />
                            <Text style={styles.emptyText}>ไม่มีประวัติ SOS ใน 30 วันที่ผ่านมา</Text>
                        </View>
                    ) : sosHistory.map((item) => <HistoryCard key={String(item._id)} item={item} />)
                )}

                {activeTab === 'call' && (
                    callHistory.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="hand-right-outline" size={60} color="#ccc" />
                            <Text style={styles.emptyText}>ไม่มีประวัติการเรียกพยาบาลใน 30 วันที่ผ่านมา</Text>
                        </View>
                    ) : callHistory.map((item) => <CallHistoryCard key={String(item._id)} item={item} />)
                )}

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        backgroundColor: '#D32F2F',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 25,
    },
    backBtn: { marginBottom: 15 },
    headerTitle: { fontSize: 24, fontWeight: 'bold', color: 'white' },
    headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },

    banner: {
        backgroundColor: '#FFEBEE', flexDirection: 'row', alignItems: 'center',
        padding: 12, marginHorizontal: 16, marginTop: -15, borderRadius: 12, zIndex: 1,
    },
    bannerIcon: { backgroundColor: '#FFCDD2', padding: 4, borderRadius: 10, marginRight: 10 },
    bannerText: { fontSize: 12, color: '#D32F2F', fontWeight: '500' },

    // ── Tabs ──
    tabRow: {
        flexDirection: 'row', marginHorizontal: 16, marginTop: 16,
        backgroundColor: '#F0F0F0', borderRadius: 12, padding: 4,
    },
    tab: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 10, borderRadius: 10, gap: 4,
    },
    activeTab: { backgroundColor: 'white', elevation: 2 },
    activeTabCall: { backgroundColor: 'white', elevation: 2 },
    tabText: { fontSize: 12, fontWeight: '600', color: '#999' },
    activeTabText: { color: '#D32F2F' },
    activeTabCallText: { color: '#FFA726' },

    scrollContent: { padding: 16, paddingTop: 16 },
    emptyContainer: { alignItems: 'center', marginTop: 60 },
    emptyText: { color: '#999', marginTop: 16, fontSize: 16 },

    // ── Active Card ──
    card: {
        backgroundColor: 'white', borderRadius: 20, marginBottom: 20,
        overflow: 'hidden', elevation: 4, borderWidth: 2, borderColor: '#D32F2F',
    },
    respondingCard: { borderColor: '#FF9800' },
    cardHeader: {
        backgroundColor: '#D32F2F', flexDirection: 'row',
        justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 8,
    },
    respondingHeader: { backgroundColor: '#FF9800' },
    headerStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'white' },
    headerLabel: { color: 'white', fontWeight: 'bold', fontSize: 12 },
    timeLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 12 },
    cardBody: { padding: 15 },
    profileRow: { flexDirection: 'row', marginBottom: 15 },
    avatar: {
        width: 60, height: 60, borderRadius: 30,
        backgroundColor: '#FFCDD2', justifyContent: 'center', alignItems: 'center',
    },
    info: { marginLeft: 15, flex: 1 },
    name: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    roomText: { color: '#666', fontSize: 13, marginLeft: 4 },
    statusBadge: {
        backgroundColor: '#FFEBEE', flexDirection: 'row', alignItems: 'center',
        alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5,
        borderRadius: 12, marginTop: 10,
    },
    statusBadgeYellow: { backgroundColor: '#FFF3E0' },
    statusText: { color: '#D32F2F', fontSize: 11, fontWeight: 'bold', marginLeft: 5 },
    statusTextYellow: { color: '#FF9800' },
    respondBtn: {
        backgroundColor: '#D32F2F', flexDirection: 'row', justifyContent: 'center',
        alignItems: 'center', padding: 15, borderRadius: 15, marginBottom: 12,
    },
    respondBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
    responderBox: {
        backgroundColor: '#FFF3E0', flexDirection: 'row', alignItems: 'center',
        padding: 12, borderRadius: 12, marginBottom: 12,
        borderWidth: 1, borderColor: '#FFE0B2',
    },
    responderText: { fontSize: 13, fontWeight: 'bold', color: '#855600' },

    // ── SOS History Card ──
    historyCard: {
        backgroundColor: 'white', borderRadius: 20, marginBottom: 16,
        overflow: 'hidden', elevation: 2, borderWidth: 1, borderColor: '#E0E0E0',
    },
    historyHeader: {
        backgroundColor: '#4CAF50', flexDirection: 'row',
        justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 8,
    },
    avatarGray: {
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center',
    },
    historyTimeRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
        backgroundColor: '#F9FAFB', borderRadius: 12, padding: 12, marginTop: 4,
    },
    historyTimeItem: { alignItems: 'center', gap: 4 },
    historyTimeLabel: { fontSize: 11, color: '#999' },
    historyTimeValue: { fontSize: 13, fontWeight: 'bold', color: '#333' },

    // ── Call Nurse History Card ──
    callCard: {
        backgroundColor: 'white', borderRadius: 20, marginBottom: 16,
        overflow: 'hidden', elevation: 2, borderWidth: 1, borderColor: '#FFE0B2',
    },
    callHeader: {
        backgroundColor: '#FFA726', flexDirection: 'row',
        justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 8,
    },
    avatarYellow: {
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: '#FFF3E0', justifyContent: 'center', alignItems: 'center',
    },
    callMsgBox: {
        flexDirection: 'row', alignItems: 'flex-start', gap: 6,
        backgroundColor: '#FFF8E1', borderRadius: 10,
        paddingHorizontal: 10, paddingVertical: 6, marginTop: 8,
    },
    callMsgText: { fontSize: 12, color: '#666', flex: 1 },
    callTimeRow: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: '#FFF8E1', borderRadius: 10,
        paddingHorizontal: 12, paddingVertical: 8, marginTop: 4,
    },
    callTimeText: { fontSize: 12, color: '#666', flex: 1 },
    readBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
    },
    readText: { fontSize: 11, color: '#4CAF50', fontWeight: '600' },
});
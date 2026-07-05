//src/screens/nurse/QuickActions/CareReportScreen.js
import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    TextInput, ScrollView, Alert, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { createCareReport, getCareReports } from '../../../services/apiClient';

const ACTIVE_COLOR = '#2FA4E7';

const MOODS = [
    { label: 'Excellent', icon: 'emoticon-excited-outline', color: '#4CAF50' },
    { label: 'Good', icon: 'emoticon-happy-outline', color: '#2FA4E7' },
    { label: 'Neutral', icon: 'emoticon-neutral-outline', color: '#FF9800' },
    { label: 'Sad', icon: 'emoticon-sad-outline', color: '#9C27B0' },
    { label: 'Distressed', icon: 'emoticon-cry-outline', color: '#F44336' },
];

const MEAL_STATUSES = [
    { label: 'Good', display: 'ทานได้ดี', icon: 'food-apple-outline', color: '#4CAF50' },
    { label: 'Fair', display: 'พอสมควร', icon: 'food-outline', color: '#FF9800' },
    { label: 'Poor', display: 'ทานได้น้อย', icon: 'food-off-outline', color: '#F44336' },
];

const MOOD_EMOJI = {
    Excellent: '😊',
    Good: '🙂',
    Neutral: '😐',
    Sad: '😢',
    Distressed: '😰',
};

const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('th-TH', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

export default function CareReportScreen({ route, navigation }) {
    const { elderName = 'ผู้สูงอายุ', elderId } = route.params || {};

    const [selectedMood, setSelectedMood] = useState('Good');
    const [selectedMeal, setSelectedMeal] = useState('Good');
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [toast, setToast] = useState({ visible: false, message: '' });

    const showToast = (message) => {
        setToast({ visible: true, message });
        setTimeout(() => setToast({ visible: false, message: '' }), 2500);
    };

    const loadHistory = async () => {
        if (!elderId) return;
        try {
            setLoadingHistory(true);
            const data = await getCareReports(elderId);
            setHistory(Array.isArray(data) ? data : []);
        } catch (e) {
            console.warn('loadHistory error:', e.message);
        } finally {
            setLoadingHistory(false);
        }
    };

    useFocusEffect(useCallback(() => { loadHistory(); }, [elderId]));

    const handleSubmit = async () => {
        if (!note.trim()) {
            return Alert.alert('แจ้งเตือน', 'กรุณากรอกบันทึกการดูแลก่อนส่งรายงาน');
        }
        if (!elderId) {
            return Alert.alert('ข้อผิดพลาด', 'ไม่พบ ID ผู้สูงอายุ');
        }
        try {
            setSubmitting(true);
            await createCareReport({
                elderly: elderId,
                mood: selectedMood,
                note: note.trim(),
                mealStatus: selectedMeal,
            });
            showToast('ส่งรายงานการดูแลให้ Admin สำเร็จ');
            setNote('');
            loadHistory();
        } catch (e) {
            Alert.alert('เกิดข้อผิดพลาด', e.response?.data?.message || e.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#FFF" />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Care Report</Text>
                        <Text style={styles.headerSub}>{elderName}</Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <Text style={styles.sectionLabel}>อาการและอารมณ์วันนี้</Text>
                    <View style={styles.moodRow}>
                        {MOODS.map((m) => {
                            const active = selectedMood === m.label;
                            return (
                                <TouchableOpacity
                                    key={m.label}
                                    style={[styles.moodItem, active && { backgroundColor: m.color + '22', borderColor: m.color }]}
                                    onPress={() => setSelectedMood(m.label)}
                                >
                                    <MaterialCommunityIcons name={m.icon} size={28} color={active ? m.color : '#CCCCCC'} />
                                    <Text style={[styles.moodText, active && { color: m.color, fontWeight: '700' }]}>
                                        {m.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.sectionLabel}>การรับประทานอาหาร</Text>
                    <View style={styles.mealRow}>
                        {MEAL_STATUSES.map((m) => {
                            const active = selectedMeal === m.label;
                            return (
                                <TouchableOpacity
                                    key={m.label}
                                    style={[styles.mealItem, active && { backgroundColor: '#EAF5FC', borderColor: '#90CAF9', borderWidth: 1.5 }]}
                                    onPress={() => setSelectedMeal(m.label)}
                                >
                                    <MaterialCommunityIcons name={m.icon} size={22} color={active ? ACTIVE_COLOR : '#CCCCCC'} />
                                    <Text style={[styles.mealText, active && { color: ACTIVE_COLOR, fontWeight: '600' }]}>
                                        {m.display}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.sectionLabel}>บันทึกการดูแล</Text>
                    <TextInput
                        style={styles.textArea}
                        placeholder="บันทึกการสังเกต กิจกรรม ยาที่ให้ หรือข้อกังวล..."
                        multiline
                        numberOfLines={6}
                        value={note}
                        onChangeText={setNote}
                        textAlignVertical="top"
                        autoCorrect={false}
                    />

                    <TouchableOpacity
                        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                        onPress={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting
                            ? <ActivityIndicator color="#FFF" />
                            : <Text style={styles.submitBtnText}>ส่งรายงาน</Text>
                        }
                    </TouchableOpacity>

                    <Text style={styles.sectionLabel}>ประวัติรายงาน</Text>

                    {loadingHistory ? (
                        <ActivityIndicator color="#73C7FF" style={{ marginVertical: 20 }} />
                    ) : history.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Ionicons name="document-outline" size={36} color="#CCC" />
                            <Text style={styles.emptyText}>ยังไม่มีประวัติรายงาน</Text>
                        </View>
                    ) : (
                        history.map((report) => {
                            const moodData = MOODS.find(m => m.label === report.mood) || MOODS[1];
                            const mealData = MEAL_STATUSES.find(m => m.label === report.mealStatus) || MEAL_STATUSES[0];
                            const nurseName = report.nurse?.userId?.name || 'พยาบาล';
                            return (
                                <View key={report._id} style={styles.historyCard}>
                                    <View style={styles.historyHeader}>
                                        <View style={[styles.badge, { backgroundColor: moodData.color + '22' }]}>
                                            <Text style={{ fontSize: 12 }}>{MOOD_EMOJI[report.mood]}</Text>
                                            <Text style={[styles.badgeText, { color: moodData.color }]}>{report.mood}</Text>
                                        </View>
                                        <View style={[styles.badge, { backgroundColor: mealData.color + '22', marginLeft: 6 }]}>
                                            <MaterialCommunityIcons name={mealData.icon} size={12} color={mealData.color} />
                                            <Text style={[styles.badgeText, { color: mealData.color }]}>{mealData.display}</Text>
                                        </View>
                                        <Text style={styles.historyTime}>{formatDate(report.date)}</Text>
                                    </View>
                                    <Text style={styles.historyNote}>{report.note}</Text>
                                    <Text style={styles.historyBy}>โดย: {nurseName}</Text>
                                </View>
                            );
                        })
                    )}
                </View>
                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Toast อยู่นอก ScrollView */}
            {toast.visible && (
                <View style={styles.toast}>
                    <Ionicons name="checkmark-circle" size={20} color="white" />
                    <Text style={styles.toastText}>{toast.message}</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: {
        backgroundColor: '#73C7FF', flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 56 : 36,
        paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 12,
    },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF' },
    headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    content: { padding: 16, marginTop: 8 },
    sectionLabel: { fontSize: 15, fontWeight: '700', color: '#333', marginTop: 20, marginBottom: 10 },
    moodRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        backgroundColor: '#FFF', borderRadius: 20, padding: 10,
        elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8,
    },
    moodItem: {
        alignItems: 'center', flex: 1, paddingVertical: 10,
        borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', marginHorizontal: 2,
    },
    moodText: { fontSize: 9, color: '#CCCCCC', marginTop: 4 },
    mealRow: { flexDirection: 'row', gap: 10 },
    mealItem: {
        flex: 1, alignItems: 'center',
        backgroundColor: '#FAFAFA', borderRadius: 10, paddingVertical: 12,
        borderWidth: 1, borderColor: '#EFEFEF',
    },
    mealText: { fontSize: 13, color: '#AAAAAA' },
    textArea: {
        backgroundColor: '#FFF', borderRadius: 16, padding: 14,
        minHeight: 130, fontSize: 15, color: '#333',
        borderWidth: 1.5, borderColor: '#EEE', elevation: 1,
    },
    submitBtn: {
        backgroundColor: '#73C7FF', padding: 17, borderRadius: 18,
        alignItems: 'center', marginTop: 20, elevation: 3,
        shadowColor: '#73C7FF', shadowOpacity: 0.35, shadowRadius: 10,
    },
    submitBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
    emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 30, alignItems: 'center', elevation: 1 },
    emptyText: { color: '#BBB', marginTop: 8, fontSize: 14 },
    historyCard: {
        backgroundColor: '#FFF', borderRadius: 16, padding: 14, marginBottom: 12,
        elevation: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    },
    historyHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 4 },
    badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, gap: 4 },
    badgeText: { fontSize: 11, fontWeight: '600' },
    historyTime: { fontSize: 11, color: '#AAA', marginLeft: 'auto' },
    historyNote: { fontSize: 14, color: '#555', lineHeight: 20 },
    historyBy: { fontSize: 11, color: '#AAA', marginTop: 8 },
    toast: {
        position: 'absolute',
        bottom: 40,
        left: 20,
        right: 20,
        backgroundColor: '#4CAF50',
        borderRadius: 12,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 6,
        zIndex: 999,
    },
    toastText: {
        color: 'white',
        marginLeft: 10,
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
    },
});
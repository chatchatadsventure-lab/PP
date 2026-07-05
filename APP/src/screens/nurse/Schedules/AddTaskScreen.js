//src/screens/nurse/Schedules/AddTaskScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createActivity, updateActivity } from '../../../services/apiClient';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function AddTaskScreen({ route, navigation }) {
    const { elderId, elderName, task, isEdit } = route.params || {};

    // ✅ ถ้าเป็น Edit ดึงค่าเดิมมาใส่ State
    const [title, setTitle] = useState(isEdit ? task?.title || '' : '');
    const [loading, setLoading] = useState(false); //  ป้องกันกดซ้ำ

    // ✅ แปลง "HH:MM" กลับเป็น Date object สำหรับ Edit mode
    const parseTimeToDate = (timeStr) => {
        if (!timeStr) return new Date();
        const [hours, minutes] = timeStr.split(':').map(Number);
        const d = new Date();
        d.setHours(hours || 0, minutes || 0, 0, 0);
        return d;
    };

    const [startTime, setStartTime] = useState(
        isEdit ? parseTimeToDate(task?.time) : new Date()
    );
    const [endTime, setEndTime] = useState(
        isEdit ? parseTimeToDate(task?.endTime) : new Date()
    );
    const [showPicker, setShowPicker] = useState(null);

    const formatTimeThai = (date) =>
        date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });

    const handleSave = async () => {
        if (!title.trim()) {
            return Alert.alert("แจ้งเตือน", "กรุณากรอกหัวข้องาน");
        }

        // ป้องกันกดซ้ำ
        if (loading) return;
        setLoading(true);

        try {
            const payload = {
                elderly: elderId || task?.elderlyId || task?.originalData?.elderly,
                topic: title.trim(),
                startTime: formatTimeThai(startTime),
                endTime: formatTimeThai(endTime),
                date: new Date(),
            };

            // เช็คก่อนส่งว่ามี elderly ไหม
            if (!payload.elderly) {
                Alert.alert("Error", "ไม่พบข้อมูลผู้สูงอายุ");
                setLoading(false);
                return;
            }

            if (isEdit) {
                // ใช้ task.activityId หรือ task.id แทน task._id
                const activityId = task._id || task.activityId || task.id;
                await updateActivity(activityId, payload);
            } else {
                await createActivity({ ...payload, status: 'Upcoming' });
            }

            navigation.goBack();

        } catch (error) {
            Alert.alert("เกิดข้อผิดพลาด", "ไม่สามารถบันทึกงานได้");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                {/* ✅ เปลี่ยน title ตาม mode */}
                <Text style={styles.headerTitle}>
                    {isEdit ? 'แก้ไขงาน' : 'เพิ่มงานใหม่'}
                </Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.formCard}>
                <Text style={styles.label}>ข้อมูลผู้สูงอายุ</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: '#F0F0F0', color: '#666' }]}
                    value={elderName}
                    editable={false}
                />

                <Text style={styles.label}>ข้อมูลงาน</Text>
                <Text style={styles.subLabel}>หัวข้องาน</Text>
                <TextInput
                    style={styles.input}
                    placeholder="เช่น พาไปเดินเล่น"
                    value={title}
                    onChangeText={setTitle}
                />
            </View>

            <View style={styles.formCard}>
                <Text style={styles.label}>เวลาดำเนินการ</Text>
                <View style={styles.timeRow}>
                    <TouchableOpacity style={styles.timeInput} onPress={() => setShowPicker('start')}>
                        <Text style={styles.timeText}>เริ่ม: {formatTimeThai(startTime)}</Text>
                        <Ionicons name="time-outline" size={20} color="#2FA4E7" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.timeInput} onPress={() => setShowPicker('end')}>
                        <Text style={styles.timeText}>ถึง: {formatTimeThai(endTime)}</Text>
                        <Ionicons name="time-outline" size={20} color="#2FA4E7" />
                    </TouchableOpacity>
                </View>

                {showPicker && (
                    <DateTimePicker
                        value={showPicker === 'start' ? startTime : endTime}
                        mode="time"
                        is24Hour={true}
                        display="spinner"
                        onChange={(event, date) => {
                            setShowPicker(null);
                            if (date) {
                                if (showPicker === 'start') setStartTime(date);
                                else setEndTime(date);
                            }
                        }}
                    />
                )}
            </View>

            {/* ✅ ปุ่มเปลี่ยนสีตาม mode + แสดง loading ตอนกำลังบันทึก */}
            <TouchableOpacity
                style={[styles.submitBtn, isEdit && { backgroundColor: '#9C27B0' }, loading && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={loading}
            >
                {loading
                    ? <ActivityIndicator color="white" />
                    : <Text style={styles.submitBtnText}>
                        {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูลงาน'}
                    </Text>
                }
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FDFDFD' },
    header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, backgroundColor: 'white' },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold' },
    formCard: { backgroundColor: 'white', margin: 16, padding: 16, borderRadius: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5 },
    label: { fontSize: 16, fontWeight: 'bold', marginBottom: 12, color: '#333' },
    subLabel: { fontSize: 14, color: '#666', marginBottom: 8 },
    input: { backgroundColor: '#F9F9F9', borderWidth: 1, borderColor: '#EEE', borderRadius: 12, padding: 12, marginBottom: 16, color: '#333' },
    timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
    timeInput: { flex: 0.48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#EEE', borderRadius: 12, padding: 12, backgroundColor: '#F9F9F9' },
    timeText: { color: '#333', fontWeight: '500', fontSize: 13 },
    submitBtn: { backgroundColor: '#5DBCFC', margin: 16, padding: 16, borderRadius: 16, alignItems: 'center', marginBottom: 40 },
    submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
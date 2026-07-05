// src/screens/nurse/Meds/AddMedScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { addMedication, updateMedication } from '../../../services/nurseService';

export default function AddMedScreen({ route, navigation }) {
    // รับ params ทั้ง Add และ Edit mode
    const { elderId, elderName, med, isEdit } = route.params || {};

    // ถ้าเป็น Edit ให้ดึงค่าเดิมมาใส่ State
    const [patientName, setPatientName] = useState(elderName || '');
    const [name, setName] = useState(isEdit ? med?.name || '' : '');
    const [dosage, setDosage] = useState(isEdit ? String(med?.quantity || '1') : '1');
    const [unit, setUnit] = useState(isEdit ? med?.unit || 'Tablet' : 'Tablet');
    const [showPicker, setShowPicker] = useState(false);

    // แปลง time string "HH:MM" กลับเป็น Date object สำหรับ Edit mode
    const parseTimeToDate = (timeStr) => {
        if (!timeStr) return new Date();
        const [hours, minutes] = timeStr.split(':').map(Number);
        const date = new Date();
        date.setHours(hours || 0, minutes || 0, 0, 0);
        return date;
    };

    const [time, setTime] = useState(
        isEdit ? parseTimeToDate(med?.time) : new Date()
    );

    const commonUnits = ['Tablet', 'Capsule', 'Sachet', 'CC', 'Spoon'];

    useEffect(() => {
        if (elderName) setPatientName(elderName);
    }, [elderName]);

    const handleSave = async () => {
        if (!name.trim() || !dosage.trim()) {
            return Alert.alert("แจ้งเตือน", "กรุณากรอกชื่อยาและจำนวนให้ครบถ้วน");
        }

        try {
            const payload = {
                elderly: elderId,
                name: name.trim(),
                quantity: Number(dosage),
                unit,
                time: time.toLocaleTimeString('th-TH', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                }),
            };

            if (isEdit) {
                // Edit mode — เรียก updateMedication
                await updateMedication(med.id, payload);
            } else {
                // Add mode — เรียก addMedication
                await addMedication({ ...payload, status: 'Upcoming' });
            }

            navigation.goBack();

        } catch (error) {
            console.error("Save Med Error:", error);
            Alert.alert("Error", "ไม่สามารถบันทึกข้อมูลยาได้");
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                {/* เปลี่ยน title ตาม mode */}
                <Text style={styles.headerTitle}>
                    {isEdit ? 'Edit Medication' : 'Add Medication'}
                </Text>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.formCard}>
                <Text style={styles.label}>Elder Name</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: '#F0F0F0', color: '#666' }]}
                    value={patientName}
                    editable={false}
                />

                <Text style={styles.label}>Medication Name</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g. Paracetamol"
                    value={name}
                    onChangeText={setName}
                />

                <Text style={styles.label}>Quantity</Text>
                <View style={styles.dosageRow}>
                    <TextInput
                        style={[styles.input, styles.dosageInput]}
                        placeholder="0"
                        value={dosage}
                        onChangeText={setDosage}
                        keyboardType="numeric"
                    />
                    <View style={styles.unitDisplay}>
                        <Text style={styles.unitDisplayText}>{unit}</Text>
                    </View>
                </View>

                <View style={styles.tagContainer}>
                    {commonUnits.map((u) => (
                        <TouchableOpacity
                            key={u}
                            style={[styles.tag, unit === u && styles.tagActive]}
                            onPress={() => setUnit(u)}
                        >
                            <Text style={[styles.tagText, unit === u && styles.tagTextActive]}>{u}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={styles.label}>Schedule Time</Text>
                <TouchableOpacity style={styles.timeInput} onPress={() => setShowPicker(true)}>
                    <Text style={styles.timeText}>
                        {time.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })} น.
                    </Text>
                    <Ionicons name="time-outline" size={22} color="#73C7FF" />
                </TouchableOpacity>

                {showPicker && (
                    <DateTimePicker
                        value={time}
                        mode="time"
                        is24Hour={true}
                        display="spinner"
                        onChange={(event, date) => {
                            setShowPicker(false);
                            if (date) setTime(date);
                        }}
                    />
                )}
            </View>

            {/* เปลี่ยนสีปุ่มตาม mode */}
            <TouchableOpacity
                style={[styles.submitBtn, isEdit && { backgroundColor: '#9C27B0' }]}
                onPress={handleSave}
            >
                <Text style={styles.submitBtnText}>
                    {isEdit ? 'Save Changes' : 'Confirm & Save'}
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9F9F9' },
    header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, backgroundColor: 'white' },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    formCard: { backgroundColor: 'white', margin: 16, padding: 20, borderRadius: 24, elevation: 4 },
    label: { fontSize: 14, fontWeight: 'bold', color: '#555', marginBottom: 8 },
    input: { backgroundColor: '#F5F5F5', borderRadius: 15, padding: 15, marginBottom: 18, fontSize: 16, borderWidth: 1, borderColor: '#EEE', color: '#333' },
    dosageRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    dosageInput: { flex: 1, marginBottom: 0, textAlign: 'center', fontWeight: 'bold', fontSize: 20 },
    unitDisplay: { backgroundColor: '#E3F2FD', padding: 15, borderRadius: 15, marginLeft: 10, minWidth: 90, alignItems: 'center' },
    unitDisplayText: { color: '#1976D2', fontWeight: 'bold' },
    tagContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
    tag: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#F0F0F0', marginRight: 8, marginBottom: 8 },
    tagActive: { backgroundColor: '#73C7FF' },
    tagText: { fontSize: 13, color: '#666' },
    tagTextActive: { color: 'white', fontWeight: 'bold' },
    timeInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 15, padding: 15 },
    timeText: { fontSize: 16, fontWeight: 'bold', color: '#333' },
    submitBtn: { backgroundColor: '#73C7FF', margin: 16, padding: 20, borderRadius: 20, alignItems: 'center' },
    submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 18 }
});
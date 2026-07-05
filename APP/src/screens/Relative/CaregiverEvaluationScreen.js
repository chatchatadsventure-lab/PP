import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stethoscope, Heart, Clock, MessageCircle, Star, Send } from 'lucide-react-native';

async function submitEvaluation(elderlyId, overallRating, dimensions, comment) {
  const { API_BASE_URL } = require('../../config');
  const AsyncStorage = require('@react-native-async-storage/async-storage').default;
  const token = await AsyncStorage.getItem('token');
  const res = await fetch(`${API_BASE_URL}/api/evaluations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ elderly: elderlyId, rating: overallRating, dimensions, comment }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data;
}

const DIMENSIONS = [
  { key: 'professionalism', label: 'ความเป็นมืออาชีพ', Icon: Stethoscope, color: '#5BB8F5', bg: '#ffffff' },
  { key: 'empathy',         label: 'ความเอาใจใส่',      Icon: Heart,        color: '#f87171', bg: '#fff1f2' },
  { key: 'punctuality',     label: 'ความตรงต่อเวลา',    Icon: Clock,        color: '#34d399', bg: '#ecfdf5' },
  { key: 'communication',   label: 'การสื่อสาร',         Icon: MessageCircle,color: '#60a5fa', bg: '#f0f0f0' },
];

const RATING_LABEL = ['', 'ต้องปรับปรุง', 'พอใช้', 'ดี', 'ดีมาก', 'ยอดเยี่ยม'];
const STAR_COLOR   = ['', '#f87171', '#fbbf24', '#a3e635', '#34d399', '#5BB8F5'];

function StarRow({ value, onChange, size = 28, activeColor = '#5BB8F5', inactiveColor = '#e0e0e0', gap = 6 }) {
  return (
    <View style={{ flexDirection: 'row', gap }}>
      {[1, 2, 3, 4, 5].map(star => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} activeOpacity={0.7}>
          <Star size={size} color={value >= star ? activeColor : inactiveColor} fill={value >= star ? activeColor : 'transparent'} strokeWidth={1.5} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function CaregiverEvaluationScreen({ navigation, route }) {
  const elderlyId = route?.params?.elderlyId;
  const [overallRating, setOverallRating] = useState(0);
  const [dimRatings, setDimRatings] = useState({ professionalism: 0, empathy: 0, punctuality: 0, communication: 0 });
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const setDim = (key, val) => setDimRatings(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async () => {
    if (overallRating === 0) { Alert.alert('แจ้งเตือน', 'กรุณาให้คะแนนโดยรวมก่อน'); return; }
    if (!elderlyId) { Alert.alert('ข้อผิดพลาด', 'ไม่พบข้อมูลผู้สูงอายุ'); return; }
    try {
      setLoading(true);
      await submitEvaluation(elderlyId, overallRating, dimRatings, comment);
      Alert.alert('สำเร็จ', 'บันทึกการประเมินเรียบร้อยแล้ว', [{ text: 'ตกลง', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('ผิดพลาด', e.message);
    } finally {
      setLoading(false);
    }
  };

  const starColor = STAR_COLOR[overallRating] || '#e0e0e0';
  const labelText = RATING_LABEL[overallRating] || 'กรุณาเลือกคะแนน';

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={20}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          <View style={s.header}>
            <Text style={s.headerTitle}>ประเมินผลการดูแล</Text>
            <Text style={s.headerSub}>วันนี้ผู้ดูแลปฏิบัติงานเป็นอย่างไรบ้าง?</Text>
          </View>

          <View style={s.overallCard}>
            <Text style={s.overallHint}>ความพึงพอใจโดยรวม</Text>
            <StarRow value={overallRating} onChange={setOverallRating} size={44} activeColor={starColor} gap={10} />
            <View style={[s.labelPill, { backgroundColor: overallRating > 0 ? starColor + '22' : '#ffffff' }]}>
              <Text style={[s.labelText, { color: overallRating > 0 ? starColor : '#90caf9' }]}>{labelText}</Text>
            </View>
          </View>

          <View style={s.secRow}><View style={s.secBar} /><Text style={s.secTitle}>ประเมินแต่ละด้าน</Text></View>

          {DIMENSIONS.map(({ key, label, Icon, color, bg }) => (
            <View key={key} style={s.dimCard}>
              <View style={s.dimTop}>
                <View style={[s.dimIconWrap, { backgroundColor: bg }]}>
                  <Icon size={18} color={color} strokeWidth={2} />
                </View>
                <Text style={s.dimLabel}>{label}</Text>
                {dimRatings[key] > 0 && (
                  <View style={[s.dimScorePill, { backgroundColor: color + '20' }]}>
                    <Text style={[s.dimScore, { color }]}>{dimRatings[key]}/5</Text>
                  </View>
                )}
              </View>
              <View style={s.dimStars}>
                <StarRow value={dimRatings[key]} onChange={val => setDim(key, val)} size={26} activeColor={color} inactiveColor="#e0f0fd" gap={6} />
              </View>
            </View>
          ))}

          <View style={[s.secRow, { marginTop: 8 }]}><View style={s.secBar} /><Text style={s.secTitle}>ข้อเสนอแนะ</Text></View>

          <TextInput
            style={s.input}
            placeholder="พิมพ์ข้อเสนอแนะของคุณที่นี่ (ถ้ามี)"
            placeholderTextColor="#90caf9"
            multiline numberOfLines={4}
            value={comment} onChangeText={setComment}
            textAlignVertical="top"
          />

          <TouchableOpacity style={[s.submitBtn, loading && { opacity: 0.65 }]} onPress={handleSubmit} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color="#fff" /> : <><Send size={18} color="#fff" strokeWidth={2} /><Text style={s.submitText}>ส่งการประเมิน</Text></>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f5f5f5' },
  scroll:       { flexGrow: 1, paddingHorizontal: 18, paddingBottom: 40, paddingTop: 8 },
  header:       { alignItems: 'center', paddingVertical: 16 },
  headerTitle:  { fontSize: 20, fontWeight: '800', color: '#1a3a5c', letterSpacing: 0.1 },
  headerSub:    { fontSize: 13, color: '#90caf9', fontWeight: '400', marginTop: 3 },
  overallCard:  { backgroundColor: '#fff', borderRadius: 20, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center', marginBottom: 22, elevation: 3, shadowColor: '#5BB8F5', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 3 }, shadowRadius: 10 },
  overallHint:  { fontSize: 13, color: '#90caf9', fontWeight: '500', marginBottom: 14, letterSpacing: 0.2 },
  labelPill:    { marginTop: 14, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20 },
  labelText:    { fontSize: 14, fontWeight: '700', letterSpacing: 0.2 },
  secRow:       { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  secBar:       { width: 4, height: 18, borderRadius: 2, backgroundColor: '#5BB8F5' },
  secTitle:     { fontSize: 16, fontWeight: '700', color: '#1a3a5c', letterSpacing: 0.1 },
  dimCard:      { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10, elevation: 2, shadowColor: '#5BB8F5', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6 },
  dimTop:       { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  dimIconWrap:  { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  dimLabel:     { fontSize: 14, fontWeight: '700', color: '#1a3a5c', flex: 1 },
  dimScorePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  dimScore:     { fontSize: 12, fontWeight: '800' },
  dimStars:     { paddingLeft: 48 },
  input:        { backgroundColor: '#fff', borderRadius: 16, padding: 16, height: 110, fontSize: 14, color: '#1a3a5c', borderWidth: 1.5, borderColor: '#eeeeee', marginBottom: 24, elevation: 1 },
  submitBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#5BB8F5', paddingVertical: 17, borderRadius: 18, elevation: 5, shadowColor: '#5BB8F5', shadowOpacity: 0.35, shadowOffset: { width: 0, height: 5 }, shadowRadius: 10 },
  submitText:   { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },
});
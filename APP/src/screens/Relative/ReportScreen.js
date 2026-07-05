import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getReports } from '../../services/apiClient';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ClipboardList, Sun, Moon, Apple, AlertOctagon, Utensils, Flame, Clock, CalendarDays, ChevronRight, Star, Pill, Activity, Heart } from 'lucide-react-native';

const MEAL_TYPE_LABEL = { breakfast: 'มื้อเช้า', lunch: 'มื้อกลางวัน', dinner: 'มื้อเย็น', snack: 'มื้อว่าง' };
const MEAL_ICON = {
  breakfast: (c) => <Sun  size={14} color={c} strokeWidth={2} />,
  lunch:     (c) => <Sun  size={14} color={c} strokeWidth={2} />,
  dinner:    (c) => <Moon size={14} color={c} strokeWidth={2} />,
  snack:     (c) => <Apple size={14} color={c} strokeWidth={2} />,
};
const SOS_STATUS = {
  active:    { label: 'รอความช่วยเหลือ',     color: '#f87171' },
  responded: { label: 'พยาบาลรับเรื่องแล้ว', color: '#fbbf24' },
  resolved:  { label: 'ปิดเรื่องแล้ว',        color: '#34d399' },
};

const B = {
  bg: '#ffffff', card: '#ffffff', blue1: '#5BB8F5', blue2: '#5BB8F5',
  blue3: '#90caf9', blue4: '#e0e0e0', blue5: '#ffffff',
  text1: '#1a3a5c', text2: '#334155', text3: '#64748b',
  green: '#34d399', amber: '#f59e0b', rose: '#f87171', sky: '#38bdf8',
};

export default function ReportScreen({ navigation, route }) {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [date, setDate]             = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [elderlyId, setElderlyId]   = useState(null);
  const dateRef = useRef(date);

  const fetchData = useCallback(async (selectedDate) => {
    try {
      setLoading(true);
      const y = selectedDate.getFullYear();
      const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const d = String(selectedDate.getDate()).padStart(2, '0');
      const data = await getReports(`${y}-${m}-${d}`);
      setReportData(data);
      setElderlyId(data.elderlyId || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    const dateFromParams = route?.params?.selectedDate;
    if (dateFromParams) {
      const newDate = new Date(dateFromParams);
      setDate(newDate); dateRef.current = newDate; fetchData(newDate);
    } else {
      fetchData(dateRef.current);
    }
  }, [route?.params?.selectedDate, fetchData]));

  const onDateChange = (event, sel) => {
    setShowPicker(false);
    if (sel) { setDate(sel); dateRef.current = sel; fetchData(sel); }
  };

  const formatDate = (d) => d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': case 'taken': return B.green;
      case 'in progress': return B.blue2;
      case 'missed': return B.rose;
      default: return B.text3;
    }
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={B.blue1} /></View>;
  if (error)   return <View style={s.center}><Text style={{ color: B.rose }}>{error}</Text></View>;

  const summary     = reportData?.summary     || {};
  const medSummary  = reportData?.medSummary  || {};
  const mealSummary = reportData?.mealSummary || {};

  const missedMeds = medSummary.missed || 0;

  const combinedData = [
    ...(reportData?.tasks || []).map(t => ({ ...t, _itemType: 'task' })),
    ...(reportData?.meals || []).map(m => ({ ...m, _itemType: 'meal' })),
    ...(reportData?.sos   || []).map(s => ({ ...s, _itemType: 'sos' })),
  ].sort((a, b) => {
    const tA = a.startTime || a.time || (a.createdAt ? new Date(a.createdAt).toISOString() : '') || '00:00';
    const tB = b.startTime || b.time || (b.createdAt ? new Date(b.createdAt).toISOString() : '') || '00:00';
    return tA.localeCompare(tB);
  });

  const isToday = date.toDateString() === new Date().toDateString();

  const renderItem = ({ item, index }) => {
    const isMeal  = item._itemType === 'meal';
    const isSOS   = item._itemType === 'sos';

    let displayStatus = item.status || 'Scheduled';
    if (!isMeal && !isSOS) {
      const s = displayStatus.toLowerCase();
      if (s !== 'taken' && s !== 'completed' && s !== 'missed') {
        const timeStr = item.startTime || item.time;
        if (timeStr) {
          const [h, m] = timeStr.split(':').map(Number);
          const itemMins = (h * 60) + (m || 0);
          
          if (isToday) {
            const now = new Date();
            const currentMins = now.getHours() * 60 + now.getMinutes();
            if (currentMins > itemMins) displayStatus = 'Missed';
          } else {
            const selected = new Date(date);
            selected.setHours(0,0,0,0);
            const today = new Date();
            today.setHours(0,0,0,0);
            if (selected < today) displayStatus = 'Missed';
          }
        }
      }
    }

    const sosInfo = SOS_STATUS[item.status] || SOS_STATUS.active;
    const accent  = isSOS ? sosInfo.color : isMeal ? B.amber : getStatusColor(displayStatus);
    const isLast  = index === combinedData.length - 1;

    const title = isSOS ? 'กดปุ่ม SOS' : isMeal ? (MEAL_TYPE_LABEL[item.mealType] || item.mealType) : (item.topic || item.name);
    const time = isSOS
      ? (item.createdAt ? new Date(item.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '-')
      : isMeal
      ? (item.date ? new Date(item.date).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) : '-')
      : (item.startTime || item.time || '-');

    const DotIcon = isSOS
      ? <AlertOctagon size={15} color="#fff" strokeWidth={2.5} />
      : isMeal
      ? (MEAL_ICON[item.mealType] || ((c) => <Utensils size={13} color={c} strokeWidth={2} />))('#fff')
      : <ClipboardList size={13} color="#fff" strokeWidth={2} />;

    return (
      <View style={s.cardRow}>
        <View style={s.tlCol}>
          <View style={[s.tlDot, { backgroundColor: accent }]}>{DotIcon}</View>
          {!isLast && <View style={[s.tlLine, { backgroundColor: accent + '40' }]} />}
        </View>
        <View style={[s.card, isSOS && { borderLeftWidth: 3, borderLeftColor: B.rose }]}>
          <View style={s.cardTop}>
            <View style={[s.pill, { backgroundColor: accent + '18' }]}>
              <View style={[s.pillDot, { backgroundColor: accent }]} />
              <Text style={[s.pillText, { color: accent }]}>
                {isSOS ? sosInfo.label : isMeal ? 'บันทึกมื้ออาหาร' : displayStatus}
              </Text>
            </View>
            <View style={s.timeRow}>
              <Clock size={11} color={B.text3} strokeWidth={1.5} />
              <Text style={s.timeText}>{time}</Text>
            </View>
          </View>
          <Text style={s.cardTitle}>{title}</Text>
          <Text style={s.cardSub}>Caregiver Update</Text>
          <View style={s.detail}>
            {!isMeal && !isSOS && item.description ? <Text style={s.detailText}>{item.description}</Text> : null}
            {!isMeal && !isSOS && item.caloriesBurned > 0
              ? <View style={s.detailRow}><Flame size={12} color={B.rose} strokeWidth={1.5} /><Text style={[s.detailText, { color: B.rose }]}>เผาผลาญ {item.caloriesBurned} Kcal</Text></View> : null}
            {isMeal && item.items?.length > 0 && <>
              {item.items.map((ing, i) => (
                <View key={i} style={s.detailRow}>
                  <View style={s.ingDot} />
                  <Text style={s.detailText}>{ing.name}  {ing.quantity}{ing.unit}  —  {ing.calories} Kcal</Text>
                </View>
              ))}
              <View style={[s.detailRow, { marginTop: 6 }]}>
                <Flame size={12} color={B.amber} strokeWidth={1.5} />
                <Text style={[s.detailText, { color: B.amber, fontWeight: '700' }]}>รวม {item.totalCalories} Kcal</Text>
              </View>
            </>}
            {isMeal && item.note ? <Text style={[s.detailText, { marginTop: 4 }]}>หมายเหตุ: {item.note}</Text> : null}
            {isSOS && item.respondedAt
              ? <View style={s.detailRow}><Activity size={12} color={B.amber} strokeWidth={1.5} /><Text style={s.detailText}>รับเรื่องเมื่อ {new Date(item.respondedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</Text></View> : null}
            {isSOS && item.resolvedAt
              ? <View style={s.detailRow}><Heart size={12} color={B.green} strokeWidth={1.5} /><Text style={s.detailText}>ปิดเรื่องเมื่อ {new Date(item.resolvedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</Text></View> : null}
            {isSOS && item.note ? <Text style={[s.detailText, { marginTop: 4 }]}>หมายเหตุ: {item.note}</Text> : null}
          </View>
        </View>
      </View>
    );
  };

  const SUMMARY_CARDS = [
    { bg: '#bae6fd', border: '#38bdf8', iconBg: '#0ea5e9', icon: <ClipboardList size={18} color="#fff" strokeWidth={2} />, value: `${summary.completed||0}/${summary.total||0}`, label: 'กิจกรรม', valueColor: '#0c4a6e' },
    { bg: '#bbf7d0', border: '#4ade80', iconBg: '#16a34a', icon: <Pill size={18} color="#fff" strokeWidth={2} />, value: `${medSummary.taken||0}/${medSummary.total||0}`, label: 'กินยาแล้ว', valueColor: '#14532d' },
    { bg: '#fed7aa', border: '#fb923c', iconBg: '#ea580c', icon: <Flame size={18} color="#fff" strokeWidth={2} />, value: `${mealSummary.totalCalories||0}`, label: 'Kcal ที่กิน', valueColor: '#7c2d12' },
    ...(missedMeds > 0 ? [{ bg: '#fee2e2', border: '#f87171', iconBg: '#ef4444', icon: <Pill size={18} color="#fff" strokeWidth={2} />, value: `${missedMeds}`, label: 'ยาพลาด', valueColor: '#7f1d1d' }] : []),
  ];

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <View style={s.header}>
          <View>
            <Text style={s.headerTitle}>{isToday ? 'รายงานวันนี้' : 'รายงานประจำวัน'}</Text>
            <Text style={s.headerSub}>{isToday ? 'ข้อมูลล่าสุด' : 'ข้อมูลย้อนหลัง'}</Text>
          </View>
          <TouchableOpacity style={s.dateBtn} onPress={() => setShowPicker(true)}>
            <CalendarDays size={14} color={B.blue1} strokeWidth={2} />
            <Text style={s.dateBtnText}>{formatDate(date)}</Text>
            <ChevronRight size={12} color={B.blue1} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {showPicker && <DateTimePicker value={date} mode="date" display="default" onChange={onDateChange} maximumDate={new Date()} />}

        <FlatList
          data={combinedData}
          keyExtractor={(item, index) => item._id || String(index)}
          contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 8 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={
            <View style={[s.center, { marginTop: 60 }]}>
              <ClipboardList size={40} color={B.blue4} strokeWidth={1.5} />
              <Text style={s.emptyText}>ไม่มีข้อมูลในวันที่เลือก</Text>
            </View>
          }
          renderItem={renderItem}
          ListFooterComponent={
            <View style={{ paddingBottom: 40 }}>
              <View style={s.secRow}>
                <Activity size={18} color={B.text1} strokeWidth={2} />
                <Text style={s.secTitle}>Daily Summary</Text>
              </View>
              <View style={s.summaryRow}>
                {SUMMARY_CARDS.map((c, i) => (
                  <View key={i} style={[s.summaryChip, { backgroundColor: c.bg, borderColor: c.border }]}>
                    <View style={[s.chipIcon, { backgroundColor: c.iconBg }]}>{c.icon}</View>
                    <Text style={[s.chipValue, { color: c.valueColor }]}>{c.value}</Text>
                    <Text style={[s.chipLabel, { color: c.valueColor + 'aa' }]}>{c.label}</Text>
                  </View>
                ))}
              </View>
              <View style={[s.mealCard, { backgroundColor: '#fed7aa', borderColor: '#fb923c' }]}>
                <View style={s.mealCardLeft}>
                  <View style={[s.chipIcon, { backgroundColor: '#ea580c' }]}><Utensils size={18} color="#fff" strokeWidth={2} /></View>
                  <Text style={[s.chipValue, { color: '#7c2d12' }]}>{mealSummary.mealsCompleted || 0}/3 มื้อ</Text>
                  <Text style={[s.chipLabel, { color: '#7c2d12aa' }]}>มื้ออาหาร</Text>
                </View>
                <View style={s.mealDots}>
                  {[{ key: 'breakfast', label: 'เช้า' }, { key: 'lunch', label: 'เที่ยง' }, { key: 'dinner', label: 'เย็น' }].map(({ key, label }) => (
                    <View key={key} style={s.mealDotItem}>
                      <View style={[s.mealDot, { backgroundColor: mealSummary[key] ? '#ea580c' : 'rgba(234,88,12,0.2)' }]} />
                      <Text style={[s.mealDotLabel, { color: '#7c2d12' }]}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <TouchableOpacity
                style={s.evalBtn}
                onPress={() => navigation.navigate('CaregiverEvaluation', { elderlyId })}
              >
                <Star size={18} color="#fff" strokeWidth={2} />
                <Text style={s.evalText}>ประเมินผลการดูแล</Text>
                <ChevronRight size={16} color="#fff" strokeWidth={2} />
              </TouchableOpacity>
            </View>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f5f5f5' },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText:   { color: '#90caf9', fontSize: 14, fontWeight: '500', marginTop: 12 },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1a3a5c', letterSpacing: 0.1 },
  headerSub:   { fontSize: 13, color: '#90caf9', fontWeight: '500', marginTop: 2 },
  dateBtn:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f0f0f0', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  dateBtnText: { color: '#5BB8F5', fontWeight: '700', fontSize: 13 },
  cardRow:     { flexDirection: 'row', marginBottom: 4 },
  tlCol:       { width: 36, alignItems: 'center', paddingTop: 2 },
  tlDot:       { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  tlLine:      { width: 2, flex: 1, marginTop: 4, marginBottom: 4, borderRadius: 1 },
  card:        { flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 12, marginLeft: 8, elevation: 2, shadowColor: '#5BB8F5', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  cardTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pill:        { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  pillDot:     { width: 6, height: 6, borderRadius: 3 },
  pillText:    { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  timeRow:     { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText:    { color: '#94a3b8', fontSize: 12 },
  cardTitle:   { fontSize: 15, fontWeight: '700', color: '#1a3a5c', marginBottom: 2, lineHeight: 20 },
  cardSub:     { fontSize: 11, color: '#90caf9', marginBottom: 10 },
  detail:      { borderTopWidth: 1, borderTopColor: '#ffffff', paddingTop: 10 },
  detailRow:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  ingDot:      { width: 5, height: 5, borderRadius: 3, backgroundColor: '#b3d9f7', marginTop: 1 },
  detailText:  { fontSize: 13, color: '#334155', lineHeight: 18 },
  secRow:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, marginBottom: 14 },
  secTitle:    { fontSize: 17, fontWeight: '700', color: '#1a3a5c', letterSpacing: 0.1 },
  summaryRow:  { flexDirection: 'row', gap: 8, marginBottom: 8 },
  summaryChip: { flex: 1, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 8, alignItems: 'center', borderWidth: 1.5, elevation: 2, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  chipIcon:    { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  chipValue:   { fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  chipLabel:   { fontSize: 11, marginTop: 3, fontWeight: '600' },
  mealCard:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, padding: 16, marginBottom: 8, borderWidth: 1.5, elevation: 2, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  mealCardLeft:{ alignItems: 'center', gap: 2 },
  mealDots:    { flexDirection: 'row', gap: 20 },
  mealDotItem: { alignItems: 'center', gap: 6 },
  mealDot:     { width: 16, height: 16, borderRadius: 8 },
  mealDotLabel:{ color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600' },
  evalBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#5BB8F5', padding: 16, borderRadius: 18, marginTop: 12, elevation: 4, shadowColor: '#5BB8F5', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10 },
  evalText:    { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.2 },
});
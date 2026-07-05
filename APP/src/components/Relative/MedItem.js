import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Pill } from 'lucide-react-native';

function getStatusStyle(status) {
  switch ((status || '').toLowerCase()) {
    case 'taken':
    case 'done':
      return { bar: '#22c55e', bg: '#dcfce7', border: '#86efac', text: '#15803d', label: 'TAKEN' };
    case 'missed':
    case 'late':
      return { bar: '#ef4444', bg: '#fee2e2', border: '#fca5a5', text: '#b91c1c', label: 'MISSED' };
    default:
      return { bar: '#f59e0b', bg: '#fef3c7', border: '#fcd34d', text: '#b45309', label: 'UPCOMING' };
  }
}

export function MedItem({ name, time, status, quantity, unit }) {
  const s = getStatusStyle(status);
  return (
    <View style={styles.card}>
      <View style={[styles.leftBar, { backgroundColor: s.bar }]} />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.nameRow}>
            <View style={[styles.iconWrap, { backgroundColor: s.bg }]}>
              <Pill size={13} color={s.text} strokeWidth={2} />
            </View>
            <Text style={styles.name}>{name || 'Medication'}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg, borderColor: s.border }]}>
            <Text style={[styles.badgeText, { color: s.text }]}>{s.label}</Text>
          </View>
        </View>
        <Text style={styles.time}>{time || '-'}</Text>
        {(quantity && unit) ? (
          <Text style={styles.dose}>{quantity} {unit}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card:     { backgroundColor: '#fff', borderRadius: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, flexDirection: 'row', overflow: 'hidden' },
  leftBar:  { width: 5 },
  content:  { flex: 1, padding: 16 },
  topRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  nameRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, marginRight: 8 },
  iconWrap: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  name:     { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1, lineHeight: 20 },
  time:     { fontSize: 13, color: '#5BB8F5', fontWeight: '600', letterSpacing: 0.1 },
  dose:     { fontSize: 13, color: '#475569', marginTop: 4 },
  badge:    { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  badgeText:{ fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
});
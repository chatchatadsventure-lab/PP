// src/screens/nurse/Schedules/SchedulesScreen.js
import React, { useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused } from '@react-navigation/native'; // ✅ เพิ่ม useIsFocused
import { Swipeable, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useNurseTasks } from '../../../hooks/nurse/useNurseTasks';
import { deleteTask } from '../../../services/nurseService';
import LoadingView from '../../../components/common/LoadingView';
import { deleteActivity, getActivities } from '../../../services/apiClient';

export default function SchedulesScreen({ route, navigation }) {
  const isFocused = useIsFocused(); // ตรวจสอบว่าหน้าจอกำลังแสดงอยู่หรือไม่

  // 1. ตรวจสอบ Params อย่างเข้มงวด: ถ้าไม่ได้โฟกัส หรือไม่มี Id ให้เป็น null เสมอ
  const elderId = isFocused ? (route.params?.elderId || null) : null;
  const elderNameFromParam = isFocused ? (route.params?.elderName || null) : null;

  const isIndividualMode = !!elderId;

  // 2. แสดง Title ให้ถูกต้องตามโหมด
  const displayTitle = useMemo(() => {
    if (!isFocused) return 'Schedule';
    return isIndividualMode ? `Schedule: ${elderNameFromParam}` : 'All Schedules';
  }, [isFocused, isIndividualMode, elderNameFromParam]);

  const { tasks, loading, loadTasks } = useNurseTasks(elderId);

  useFocusEffect(
    useCallback(() => {
      loadTasks();

    }, [loadTasks])
  );

  const getCurrentDate = () => {
    const now = new Date();
    const options = { month: 'short', day: 'numeric' };
    return `Today, ${now.toLocaleDateString('en-US', options)}`;
  };

  const getStatusColor = (item) => {
    if (item.completed) return '#B0BEC5';
    if (item.title?.toLowerCase().includes('vital')) return '#4CAF50';
    return '#5DBCFC';
  };

  const handleDelete = (task) => {

    const activityId = task.activityId || task._id || task.id;

    if (!activityId) {
      Alert.alert("Error", "ไม่พบ ID ของงาน");
      return;
    }

    Alert.alert("ลบงาน", "คุณต้องการลบงานนี้ใช่หรือไม่?", [
      { text: "ยกเลิก", style: "cancel" },
      {
        text: "ลบ",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteActivity(activityId);
            loadTasks();
          } catch (error) {
            Alert.alert("Error", "ไม่สามารถลบงานได้ในขณะนี้");
          }
        }
      }
    ]);
  };

  const renderRightActions = (item) => (
    <View style={styles.swipeActionsContainer}>
      <TouchableOpacity
        style={[styles.swipeActionBtn, { backgroundColor: '#FFC107' }]}
        onPress={() => navigation.navigate('AddTask', {
          task: item,
          isEdit: true,
          elderId: elderId || item.elderlyId, // fallback ไปใช้ของ task
          elderName: isIndividualMode ? elderNameFromParam : ''
        })}
      >
        <Ionicons name="pencil" size={20} color="white" />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.swipeActionBtn, { backgroundColor: '#FF5252' }]}
        onPress={() => handleDelete(item)}
      >
        <Ionicons name="trash" size={20} color="white" />
      </TouchableOpacity>
    </View>
  );

  if (loading && !tasks.length) return <LoadingView />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {isIndividualMode ? (
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#333" />
              </TouchableOpacity>
            ) : <View style={{ width: 24 }} />}

            <Text style={styles.headerTitle}>{displayTitle}</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.dateSelector}>
            <Ionicons name="calendar-outline" size={16} color="#5DBCFC" />
            <Text style={styles.dateText}>{getCurrentDate()}</Text>
          </View>
        </View>

        <FlatList
          data={tasks}
          keyExtractor={(item, index) =>
            item.id ? String(item.id) : `task-${index}`
          }
          renderItem={({ item, index }) => (
            <Swipeable
              key={item.id ? String(item.id) : `task-${index}`}
              renderRightActions={() => renderRightActions(item)}>
              <View style={[styles.taskCard, { borderColor: getStatusColor(item) + '40' }]}>
                <View style={[styles.statusLine, { backgroundColor: getStatusColor(item) }]} />

                <View style={styles.cardInfo}>
                  <View style={styles.timeRow}>
                    <View style={styles.timeBadge}>
                      <Text style={styles.timeText}>
                        {item.time}{item.endTime ? ` - ${item.endTime}` : ''}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, {
                      backgroundColor: item.completed ? '#4CAF50' : '#EAF7FF'
                    }]}>
                      <Text style={[styles.statusLabel, { color: item.completed ? 'white' : getStatusColor(item) }]}>
                        {item.completed ? '✓ Completed' : 'Upcoming'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.taskTitle}>{item.title}</Text>

                  <View style={styles.elderInfo}>
                    <Ionicons name="person-circle-outline" size={16} color="#5DBCFC" />
                    <Text style={styles.elderName}>{item.elderName}</Text>
                  </View>
                </View>
              </View>
            </Swipeable>
          )}
        />

        {isIndividualMode && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('AddTask', {
              elderId: elderId,
              elderName: elderNameFromParam
            })}
          >
            <Ionicons name="add" size={32} color="white" />
          </TouchableOpacity>
        )}
      </View>
    </GestureHandlerRootView>
  );
} const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20,
    backgroundColor: 'white',
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1A1A2E' },
  dateSelector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: 16, backgroundColor: '#EAF7FF',
    paddingVertical: 8, paddingHorizontal: 16,
    borderRadius: 20, alignSelf: 'center',
  },
  dateText: { marginLeft: 6, color: '#5DBCFC', fontWeight: '700', fontSize: 13 },
  listContent: { padding: 20, paddingBottom: 100 },
  taskCard: {
    flexDirection: 'row', backgroundColor: 'white',
    borderRadius: 20, marginHorizontal: 16, marginBottom: 14,
    minHeight: 150, borderWidth: 1,
    overflow: 'hidden', elevation: 3,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 6,
  },
  statusLine: { width: 6, height: '100%' },
  cardInfo: { flex: 1, padding: 20, justifyContent: 'center', gap: 8 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 14, color: '#5DBCFC', fontWeight: '600', marginLeft: 4 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusLabel: { fontSize: 13, fontWeight: '700' },
  taskTitle: { fontSize: 20, fontWeight: 'bold', color: '#1A1A2E', lineHeight: 26 },
  elderInfo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  elderName: { fontSize: 14, color: '#5DBCFC', fontWeight: '500' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 40 },
  fab: {
    position: 'absolute', bottom: 30, right: 20,
    backgroundColor: '#5DBCFC', width: 60, height: 60,
    borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5,
  },
  swipeActionsContainer: { flexDirection: 'row', width: 160, marginBottom: 14, marginLeft: 12, marginHorizontal: 16 },
  swipeActionBtn: { flex: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 20, marginLeft: 10 },
});
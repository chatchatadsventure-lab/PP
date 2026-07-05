// src/screens/nurse/Home/NurseHomeScreen.js
import React, { useState, useCallback } from 'react';
import { Alert, ScrollView, View, Text, StyleSheet, RefreshControl } from 'react-native';
import { useNurseHome } from '../../../hooks/nurse/useNurseHome';
import { getAssignedElderly, getActivities, getMedications, getNurseByUserId, respondSOS } from '../../../services/apiClient';
import HeaderGreeting from '../../../components/nurse/HeaderGreeting';
import SOSAlertCard from '../../../components/nurse/SOSAlertCard';
import ElderCard from '../../../components/nurse/ElderCard';
import QuickActionButton from '../../../components/nurse/QuickActionButton';
import LoadingView from '../../../components/common/LoadingView';
import ErrorView from '../../../components/common/ErrorView';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function NurseHomeScreen({ navigation, route }) {
  const { greeting, loading: hookLoading, error: hookError } = useNurseHome();

  const [assignedElders, setAssignedElders] = useState([]);
  const [totalPendingTasks, setTotalPendingTasks] = useState(0);
  const [dbLoading, setDbLoading] = useState(true);
  const [activeNurseId, setActiveNurseId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchHomeData = async () => {
    try {
      if (!refreshing) setDbLoading(true);
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) { console.error('No userId in storage'); return; }

      const nurseProfile = await getNurseByUserId(userId);
      const nurseId = nurseProfile._id;
      setActiveNurseId(nurseId);

      const eldersData = await getAssignedElderly(nurseId);
      setAssignedElders(eldersData);

      const myElderIds = eldersData.map(e => String(e.id));
      if (myElderIds.length === 0) {
        setAssignedElders([]);
        setTotalPendingTasks(0);
        return;
      }

      const [allActivities, ...allMedsResults] = await Promise.all([
        getActivities(),
        ...myElderIds.map(id => getMedications(id))
      ]);

      const pendingActivitiesCount = allActivities.filter(task =>
        myElderIds.includes(task.elderly) && task.status?.toLowerCase() !== 'completed'
      ).length;

      const pendingMedsCount = allMedsResults.flat()
        .filter(m => m.status?.toLowerCase() !== 'taken').length;

      setTotalPendingTasks(pendingActivitiesCount + pendingMedsCount);

    } catch (error) {
      console.error('Fetch Home Data Error:', error);
    } finally {
      setDbLoading(false);
      setRefreshing(false);
    }
  };

  const handleRespond = (sos) => {
    Alert.alert(
      "ยืนยันการรับเรื่อง",
      `คุณต้องการรับเรื่อง SOS นี้ใช่หรือไม่?`,
      [
        { text: "ยกเลิก", style: "cancel" },
        {
          text: "รับเรื่อง", style: "destructive",
          onPress: async () => {
            try {
              await respondSOS(sos._id);
              navigation.navigate('Emergency');
            } catch (e) {
              Alert.alert("Error", "ไม่สามารถรับเรื่องได้");
            }
          }
        }
      ]
    );
  };

  const onRefresh = useCallback(() => { setRefreshing(true); fetchHomeData(); }, []);
  const handleElderPress = (elder) => {
    const id = elder.id || elder._id;
    if (!id) return;
    navigation.navigate('NurseTasks', { elderId: id, elderName: elder.name });
  };

  useFocusEffect(useCallback(() => { fetchHomeData(); }, []));

  if (hookLoading || dbLoading) return <LoadingView />;
  if (hookError) return <ErrorView message={hookError} />;

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContainer}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2FA4E7']} />}
    >
      <View style={styles.headerContainer}>
        <HeaderGreeting text={greeting || 'Good Morning!'} taskCount={totalPendingTasks} />
      </View>



      <View style={styles.sectionMargin}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>My Patients</Text>
          <Text style={styles.taskText}>{assignedElders.length} Persons</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        {assignedElders.length > 0 ? (
          assignedElders.map((elder, index) => (
            <ElderCard
              key={String(elder.id || elder._id || index)}
              name={elder.name || 'Unknown'}
              age={elder.age || 'N/A'}
              image={elder.image}
              conditions={
                Array.isArray(elder.conditions) && elder.conditions.length > 0
                  ? elder.conditions.map(c => c.disease).join(', ')
                  : 'ไม่มีโรคประจำตัว'
              }
              onPress={() => handleElderPress(elder)}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>ไม่มีรายชื่อผู้สูงอายุที่ได้รับมอบหมาย</Text>
            <Text style={styles.emptySubText}>Nurse ID: {activeNurseId}</Text>
          </View>
        )}
      </View>

      <View style={styles.sectionMargin}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionGrid}>
          <QuickActionButton label="Care Report" icon="document-text-outline" onPress={() => navigation.navigate('CareReport')} />
          <QuickActionButton label="Emergency" icon="warning-outline" onPress={() => navigation.navigate('Emergency')} />
          <QuickActionButton label="Calculate" icon="calculator-outline" onPress={() => navigation.navigate('QuickCalculate')} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { paddingBottom: 32, backgroundColor: '#F8F9FA' },
  headerContainer: { backgroundColor: '#5DBCFC', paddingTop: 54, paddingBottom: 28, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  sectionMargin: { marginTop: 24, paddingHorizontal: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontWeight: 'bold', fontSize: 18, color: '#333' },
  taskText: { color: '#2FA4E7', fontWeight: '600' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12 },
  emptyContainer: { padding: 30, alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, marginTop: 10, borderWidth: 1, borderColor: '#EEE', borderStyle: 'dashed' },
  emptyText: { color: '#999', fontSize: 15 },
  emptySubText: { color: '#CCC', fontSize: 12, marginTop: 5 },
});
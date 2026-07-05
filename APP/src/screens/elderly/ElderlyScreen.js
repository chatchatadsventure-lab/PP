import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, Modal, ActivityIndicator, Alert, RefreshControl, LayoutAnimation, UIManager, Platform } from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import { io } from 'socket.io-client';
import LottieView from 'lottie-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthContext } from '../../contexts/AuthContext';
import { useContext } from 'react';

// ฟังก์ชันคัดกรอง "วันนี้"
const isToday = (dateString) => {
  if (!dateString) return false;
  const dbDate = new Date(dateString);
  const today = new Date();
  return dbDate.getDate() === today.getDate() &&
         dbDate.getMonth() === today.getMonth() &&
         dbDate.getFullYear() === today.getFullYear();
};

// ฟังก์ชันแปลงวันที่เป็นภาษาไทย
const getTodayThaiFormat = () => {
  const today = new Date();
  return today.toLocaleDateString('th-TH', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  });
};

const isTaskDone = (status) => {
  if (!status) return false;
  const s = status.toLowerCase();
  return s === 'completed' || s === 'taken';
};

export default function ElderlyScreen({ navigation }) {
  // State สำหรับเก็บข้อมูล
  const [activeCard, setActiveCard] = useState(null); 
  const [showCaregiverModal, setShowCaregiverModal] = useState(false);
  const [elderlyData, setElderlyData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCalling, setIsCalling] = useState(false);
  const [isSOSCalling, setIsSOSCalling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sosStatus, setSosStatus] = useState('idle');
  
  // 🌟 เพิ่ม State สำหรับควบคุม Popup Success Animation
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);

  const { logout } = useContext(AuthContext);
  const socketRef = useRef(null);

  useEffect(() => {
    const connectSocket = async () => {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        socketRef.current = io('https://se-project-oldiecare.onrender.com', {
            auth: { token },
            transports: ['websocket']
        });

        socketRef.current.on('sosResponded', (data) => {
            Alert.alert("พยาบาลรับเรื่องแล้ว!", "โปรดรอสักครู่นะคะ");
            setSosStatus('idle');
            setActiveCard(null);
        });
    };

    connectSocket();

    return () => {
        socketRef.current?.disconnect();
    };
  }, []);

  const fetchElderlyData = async () => {
    try {
      const storedUserId = await AsyncStorage.getItem('userId');
      const storedUserName = await AsyncStorage.getItem('userName'); 
      const storedUserImage = await AsyncStorage.getItem('userImage');
      const token = await AsyncStorage.getItem('token');
      
      if (!storedUserId || !token) {
        Alert.alert("ข้อผิดพลาด", "ไม่พบข้อมูลการล็อกอิน กรุณาเข้าสู่ระบบใหม่");
        setIsLoading(false);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      const profileRes = await fetch(`https://se-project-oldiecare.onrender.com/api/users/elderly/by-user/${storedUserId}`, { headers });
      const profileData = await profileRes.json();

      if (!profileRes.ok || !profileData || !profileData._id) {
          throw new Error("ไม่สามารถดึงข้อมูลโปรไฟล์ได้");
      }

      const realElderlyId = profileData._id; 
      const nurseId = profileData.assignedNurse?._id || profileData.assignedNurse; 
      const [medsRes, actRes, nurseRes] = await Promise.all([
        fetch(`https://se-project-oldiecare.onrender.com/api/medication?elderlyId=${realElderlyId}&t=${Date.now()}`, { headers }),
        fetch(`https://se-project-oldiecare.onrender.com/api/activity?elderlyId=${realElderlyId}&t=${Date.now()}`, { headers }),
        nurseId ? fetch(`https://se-project-oldiecare.onrender.com/api/users/nurses/${nurseId}`, { headers }) : Promise.resolve(null)
      ]);

      const medsData = await medsRes.json();
      const actData = await actRes.json();
      
      let apiNurseName = "ยังไม่มีผู้ดูแล";
      if (nurseRes && nurseRes.ok) {
          const nurseData = await nurseRes.json();
          apiNurseName = nurseData.userId?.name || "พยาบาลประจำตัว";
      }

      let activitiesList = [];
      if (Array.isArray(actData)) {
          activitiesList = actData;
      } else if (actData && Array.isArray(actData.data)) {
          activitiesList = actData.data;
      }
      
      const todayMedications = Array.isArray(medsData) 
          ? medsData.filter(med => isToday(med.date || med.createdAt)) 
          : [];
          
      const todayActivities = activitiesList.filter(act => isToday(act.date || act.createdAt));
      const apiImage = profileData.userId?.profileImage || profileData.profileImage;
      const finalImageSource = apiImage 
          ? { uri: apiImage }
          : (storedUserImage ? { uri: storedUserImage }
          : { uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(storedUserName || 'Elderly')}&background=5BB8F5&color=fff&size=200` });
      
      setElderlyData({
        name: storedUserName || "ไม่ระบุชื่อ",
        date: getTodayThaiFormat(),
        image: finalImageSource,
        medications: todayMedications,
        activities: todayActivities,
        nurseName: apiNurseName
      });

    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchElderlyData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchElderlyData();
    setRefreshing(false);
  };

  const toggleCard = (cardName) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (activeCard === cardName) {
      setActiveCard(null);
    } else {
      setActiveCard(cardName);
    }
  };

  const Header = () => (
    <View style={styles.headerContainer}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={styles.headerContent}>
          <Image source={elderlyData.image} style={styles.profileImage} />
          <View>
            <Text style={styles.greetingText}>สวัสดีค่ะ</Text>
            <Text style={styles.nameText}>{elderlyData.name}</Text>
          </View>
        </View>
        
        <TouchableOpacity 
          onPress={async () => {
             await AsyncStorage.clear();
             logout();
          }} 
          style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20 }}
        >
          <Ionicons name="log-out-outline" size={24} color="white" />
        </TouchableOpacity>
      </View>
      <Text style={styles.dateText}>{elderlyData.date}</Text>
    </View>
  );

  const BottomNav = () => (
    <View style={styles.bottomNav}>
      <TouchableOpacity style={styles.navItem} onPress={() => setActiveCard('activities')}>
        <View style={[styles.navIconBg, activeCard === 'activities' && styles.activeNavBg]}>
             <FontAwesome5 name="clipboard-list" size={20} color={activeCard === 'activities' ? "white" : "#888"} />
        </View>
        <Text style={[styles.navText, activeCard === 'activities' && styles.activeNavText]}>กิจกรรม</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.navItem} onPress={() => setActiveCard('meds')}>
        <View style={[styles.navIconBg, activeCard === 'meds' && styles.activeNavBg]}>
            <MaterialCommunityIcons name="pill" size={24} color={activeCard === 'meds' ? "white" : "#888"} />
        </View>
        <Text style={[styles.navText, activeCard === 'meds' && styles.activeNavText]}>ยา</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} onPress={() => setActiveCard('sos')}>
        <View style={[styles.navIconBg, activeCard === 'sos' && {backgroundColor: '#FF3B30'}]}>
            <MaterialCommunityIcons name="phone" size={24} color={activeCard === 'sos' ? "white" : "#888"} />
        </View>
        <Text style={[styles.navText, activeCard === 'sos' && {color: '#FF3B30'}]}>SOS</Text>
      </TouchableOpacity>
    </View>
  );

  const renderActivitiesCard = () => {
    const isExpanded = activeCard === 'activities';
    const acts = elderlyData.activities || [];

    return (
      <View key="activities" style={styles.cardContainer}>
        <TouchableOpacity 
          style={[styles.menuCard, isExpanded && styles.expandedHeader]} 
          onPress={() => toggleCard('activities')}
          activeOpacity={0.9}
        >
          <View style={[styles.menuIconCircle, {backgroundColor: '#E3F2FD'}]}>
            <FontAwesome5 name="clipboard-list" size={24} color="#007AFF" />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>กิจกรรมวันนี้</Text>
            <Text style={styles.menuSubtitle}>{acts.length > 0 ? `${acts.length} รายการ` : 'ไม่มีกิจกรรม'}</Text>
          </View>
          <Ionicons name={isExpanded ? "chevron-down" : "chevron-forward"} size={24} color="#007AFF" />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {acts.length > 0 ? (
              acts.map((act, index) => {
                const done = isTaskDone(act.status);
                return (
                <View key={index} style={styles.activityItem}>
                    <Text style={styles.timeText}>{act.startTime || "เวลาไม่ระบุ"}</Text>
                    <View style={[styles.activityCardContent, done && { opacity: 0.6 }]}>
                        <View style={[styles.activityIconCircle, done && { backgroundColor: '#4CAF50' }]}>
                            <MaterialCommunityIcons name="clipboard-text" size={24} color="white" />
                        </View>
                        <View style={{flex:1}}>
                            <Text style={[styles.actTitle, done && { textDecorationLine: 'line-through', color: '#888' }]}>{act.topic || "กิจกรรม"}</Text>
                            <Text style={styles.actSub}>{act.description || "-"}</Text>
                        </View>
                        {done ? (
                            <Ionicons name="checkmark-circle" size={28} color="#4CAF50" />
                        ) : (
                            <View style={styles.radioEmpty} />
                        )}
                    </View>
                </View>
              )})
            ) : (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: '#888', fontSize: 16 }}>วันนี้ไม่มีกิจกรรมที่ต้องทำค่ะ</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderMedsCard = () => {
    const isExpanded = activeCard === 'meds';
    const meds = elderlyData.medications || [];

    return (
      <View key="meds" style={styles.cardContainer}>
        <TouchableOpacity 
          style={[styles.menuCard, isExpanded && styles.expandedHeader]} 
          onPress={() => toggleCard('meds')}
          activeOpacity={0.9}
        >
          <View style={[styles.menuIconCircle, {backgroundColor: '#E8F5E9'}]}>
            <MaterialCommunityIcons name="pill" size={28} color="#4CAF50" />
          </View>
          <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>ยาของฉัน</Text>
            <Text style={styles.menuSubtitle}>{meds.length > 0 ? `มีรายการยา ${meds.length} รายการ` : 'ไม่มียาที่ต้องทาน'}</Text>
          </View>
          <Ionicons name={isExpanded ? "chevron-down" : "chevron-forward"} size={24} color="#4CAF50" />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {meds.length > 0 ? (
              meds.map((med, index) => {
                const done = isTaskDone(med.status);
                let missed = false;
                
                // ลอจิกเช็คเวลา (ถ้าเลยเวลาแล้วยังไม่กิน ถือว่า Missed)
                if (!done) {
                  if (med.status?.toLowerCase() === 'missed') {
                    missed = true;
                  } else if (med.time) {
                    const now = new Date();
                    const currentMins = now.getHours() * 60 + now.getMinutes();
                    const [h, m] = med.time.split(':').map(Number);
                    if (currentMins > (h * 60 + (m || 0))) {
                      missed = true;
                    }
                  }
                }

                return (
                <View key={index} style={styles.medItem}>
                   <Text style={styles.timeText}>{med.time || "08:00 เช้า"} ({med.frequency || "-"})</Text>
                   <View style={[styles.medCardContent, done && { opacity: 0.6 }, missed && { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2', borderWidth: 1 }]}>
                        <View style={[styles.medIconBig, done && { backgroundColor: '#4CAF50' }, missed && { backgroundColor: '#FF3B30' }]}>
                          <MaterialCommunityIcons name="pill" size={30} color="white" />
                        </View>
                        <View style={{flex:1}}>
                           <Text style={[styles.medName, done && { textDecorationLine: 'line-through', color: '#888' }, missed && { color: '#D32F2F' }]}>{med.name}</Text>
                           <Text style={[styles.medDosage, missed && { color: '#D32F2F' }]}>{med.dosage?.amount || med.quantity || ''} {med.dosage?.unit || med.unit || ''}</Text>
                           {/* 🌟 แสดงคำเตือนถ้าพลาดกินยา */}
                           {missed && <Text style={{ color: '#FF3B30', fontSize: 13, fontWeight: 'bold', marginTop: 4 }}>เลยเวลาทานยาแล้ว!</Text>}
                        </View>
                        {done ? (
                            <Ionicons name="checkmark-circle" size={28} color="#4CAF50" />
                        ) : missed ? (
                            <Ionicons name="alert-circle" size={28} color="#FF3B30" />
                        ) : (
                            <View style={styles.radioEmpty} />
                        )}
                   </View>
                </View>
              )})
            ) : (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: '#888', fontSize: 16 }}>วันนี้ไม่มียาที่ต้องทานค่ะ แข็งแรงมาก!</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderCaregiverCard = () => (
    <View key="caregiver" style={styles.cardContainer}>
      <TouchableOpacity style={styles.menuCard} onPress={() => setShowCaregiverModal(true)}>
        <View style={[styles.menuIconCircle, {backgroundColor: '#F3E5F5'}]}>
          <FontAwesome5 name="user-nurse" size={24} color="#9C27B0" />
        </View>
        <View style={styles.menuTextContainer}>
          <Text style={styles.menuTitle}>เรียกผู้ดูแล</Text>
          <Text style={styles.menuSubtitle}>{elderlyData?.nurseName || "กำลังโหลด..."}</Text>
        </View>
        <Ionicons name="notifications" size={24} color="#9C27B0" />
      </TouchableOpacity>
    </View>
  );

  const renderSOSCard = () => (
    <View key="sos" style={styles.cardContainer}>
      <TouchableOpacity style={styles.menuCard} onPress={() => setActiveCard('sos')}>
        <View style={[styles.menuIconCircle, {backgroundColor: '#FFEBEE'}]}>
          <MaterialCommunityIcons name="phone-in-talk" size={24} color="#FF3B30" />
        </View>
        <View style={styles.menuTextContainer}>
          <Text style={[styles.menuTitle, {color: '#FF3B30'}]}>ฉุกเฉิน SOS</Text>
          <Text style={styles.menuSubtitle}>กดเพื่อขอความช่วยเหลือ</Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  const handleCallCaregiver = async () => {
    setIsCalling(true);
    try {
      const storedUserId = await AsyncStorage.getItem('userId');
      const token = await AsyncStorage.getItem('token'); 

      if (!storedUserId || !token) {
        Alert.alert("ข้อผิดพลาด", "ไม่พบข้อมูลการยืนยันตัวตนกรุณาล็อกอินใหม่");
        setIsCalling(false);
        return;
      }

      const response = await fetch(`https://se-project-oldiecare.onrender.com/api/notifications/call-caregiver`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          elderlyId: storedUserId,
          type: 'call_caregiver',
          title: 'เรียกผู้ดูแล',
          message: 'ผู้สูงอายุต้องการความช่วยเหลือ'
        })
      });

      if (!response.ok) {
        throw new Error('ไม่สามารถส่งข้อมูลไปที่เซิร์ฟเวอร์ได้');
      }

      setShowCaregiverModal(false); 
      
      // 🌟 เรียกใช้ Animation แทน Alert ปกติ
      setShowSuccessAnim(true);
      setTimeout(() => {
          setShowSuccessAnim(false);
      }, 2500); // แสดงไว้ 2.5 วินาทีแล้วซ่อน
      
    } catch (error) {
      console.error("Call Caregiver Error:", error);
      Alert.alert("ผิดพลาด", "ไม่สามารถเรียกผู้ดูแลได้ในขณะนี้");
    } finally {
      setIsCalling(false);
    }
  };

  const handleEmergencySOS = async () => {
    setIsSOSCalling(true);
    try {
      const storedUserId = await AsyncStorage.getItem('userId');
      const token = await AsyncStorage.getItem('token'); 
      const elderlyId = await AsyncStorage.getItem('elderlyId'); 

      if (!storedUserId || !token) {
        Alert.alert("ข้อผิดพลาด", "ไม่พบข้อมูลการยืนยันตัวตนกรุณาล็อกอินใหม่");
        setIsSOSCalling(false);
        return;
      }

      const response = await fetch(`https://se-project-oldiecare.onrender.com/api/sos`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        let errorMessage = 'ไม่สามารถส่งสัญญาณ SOS ได้';
        try {
           const errorData = await response.json();
           errorMessage = errorData.message || errorData.error || errorMessage;
        } catch (e) {
           console.log("Backend did not return JSON");
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (socketRef.current?.connected) {
          socketRef.current.emit('triggerSOS', {
              elderlyId: elderlyId || storedUserId,
              sosId: data.sosId || data.sos?._id || data.data?._id || null
          });
      }

      setSosStatus('waiting'); 
      
      // 🌟 เรียกใช้ Animation แทน Alert
      setShowSuccessAnim(true);
      setTimeout(() => {
          setShowSuccessAnim(false);
      }, 2500); // แสดงไว้ 2.5 วินาทีแล้วซ่อน
      
    } catch (error) {
      console.error("SOS Error:", error.message);
      Alert.alert("ผิดพลาด", error.message);
    } finally {
      setIsSOSCalling(false);
    }
  };

  // 🌟 Component หน้าต่าง Popup อนิเมชัน
  const SuccessPopup = () => (
    <Modal transparent={true} visible={showSuccessAnim} animationType="fade">
        <View style={styles.successOverlay}>
            <View style={styles.successBox}>
                <LottieView
                    source={require('../../../assets/Tick animation - success feedback.json')}
                    autoPlay
                    loop={false}
                    style={{ width: 140, height: 140 }}
                />
                <Text style={styles.successText}>ส่งข้อมูลสำเร็จ</Text>
            </View>
        </View>
    </Modal>
  );

  const SOSFullView = () => (
    <View style={styles.sosContainer}>
        <Text style={styles.sosHeaderText}>EMERGENCY</Text>
        
        <TouchableOpacity 
            style={styles.sosMainButton} 
            activeOpacity={0.8} 
            onPress={handleEmergencySOS}
            disabled={isSOSCalling || sosStatus === 'waiting'}
        >
            {sosStatus === 'waiting' ? (
                <LottieView
                    source={require('../../../assets/Sos animation.json')}
                    autoPlay
                    loop
                    style={{ width: 350, height: 350 }} 
                />
            ) : (
                <View style={styles.sosButtonSolid}>
                    {isSOSCalling ? (
                        <ActivityIndicator size="large" color="white" />
                    ) : (
                        <Text style={styles.sosText}>SOS</Text>
                    )}
                </View>
            )}
        </TouchableOpacity>
        
        <Text style={styles.sosWaitText}>
            {sosStatus === 'waiting' 
                ? "กำลังรอพยาบาลตอบรับ...\nโปรดถือโทรศัพท์ไว้ใกล้ตัว" 
                : "หากเกิดเหตุฉุกเฉิน\nกดปุ่มด้านบนเพื่อขอความช่วยเหลือ"}
        </Text>
        
        <TouchableOpacity 
            style={styles.sosCancelButton} 
            onPress={() => {
                setActiveCard(null);  
            }}
        >
             <Text style={styles.sosCancelText}>กลับหน้าหลัก</Text>
        </TouchableOpacity>
    </View>
  );

  const CaregiverModal = () => (
    <Modal animationType="fade" transparent={true} visible={showCaregiverModal} onRequestClose={() => !isCalling && setShowCaregiverModal(false)}>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <FontAwesome5 name="user-nurse" size={24} color="white" />
                    <View style={{marginLeft: 15}}>
                        <Text style={styles.modalTitle}>เรียกผู้ดูแล</Text>
                        <Text style={styles.modalSub}>{elderlyData?.nurseName || "พยาบาลประจำตัว"}</Text>
                    </View>
                </View>
                <Text style={styles.modalQuestion}>ต้องการเรียกผู้ดูแลใช่หรือไม่ ?</Text>
                
                <View style={styles.modalActions}>
                    <TouchableOpacity 
                        style={{ padding: 10 }}
                        onPress={() => setShowCaregiverModal(false)}
                        disabled={isCalling} 
                    >
                        <Text style={[styles.actionCancel, isCalling && {opacity: 0.5}]}>ยกเลิก</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                        style={{ padding: 10 }}
                        onPress={handleCallCaregiver} 
                        disabled={isCalling}
                    >
                        {isCalling ? (
                            <ActivityIndicator size="small" color="#9C27B0" />
                        ) : (
                            <Text style={styles.actionConfirm}>เรียกเลย</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    </Modal> 
  );

  const renderContent = () => {
    let sections = [
      { key: 'activities', component: renderActivitiesCard() },
      { key: 'meds', component: renderMedsCard() },
      { key: 'caregiver', component: renderCaregiverCard() },
      { key: 'sos', component: renderSOSCard() },
    ];

    if (activeCard && activeCard !== 'sos') {
      const activeIndex = sections.findIndex(s => s.key === activeCard);
      if (activeIndex > -1) {
        const activeItem = sections.splice(activeIndex, 1)[0];
        sections.unshift(activeItem);
      }
    }

    return sections.map(s => s.component);
  };

  if (isLoading || !elderlyData) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAFAFA' }}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10, color: '#555' }}>กำลังดึงข้อมูลคุณยาย...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      {activeCard === 'sos' ? (
          <SOSFullView /> 
      ) : (
        <>
            <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
                <LottieView
                    source={require('../../../assets/Background Blob.json')}
                    autoPlay
                    loop
                    resizeMode="cover"
                    style={{ width: '100%', height: '100%', opacity: 0.15 }} 
                />
            </View>

            <Header />
            <ScrollView 
              style={styles.contentContainer}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#007AFF']} />
              }
            >
               {renderContent()}
               <View style={{height: 100}} /> 
            </ScrollView>
            <BottomNav />
            <CaregiverModal />
        </>
      )}

      {/* 🌟 นำ Modal แจ้งเตือนสำเร็จมาวางไว้ตรงนี้ */}
      <SuccessPopup />
      
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  headerContainer: { backgroundColor: '#5BB8F5', paddingTop: 50, paddingBottom: 25, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, marginBottom: 10 },
  headerContent: { flexDirection: 'row', alignItems: 'center' },
  profileImage: { width: 55, height: 55, borderRadius: 27.5, marginRight: 15, borderWidth: 2, borderColor: 'white' },
  greetingText: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  nameText: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  dateText: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 8 },
  contentContainer: { padding: 20 },
  cardContainer: { marginBottom: 10 },
  
  menuCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 18, 
    borderRadius: 20, 
    backgroundColor: '#FFFFFF', 
    marginBottom: 0,
    borderWidth: 1,
    borderColor: '#EAEAEA'
  },
  expandedHeader: { 
    borderBottomLeftRadius: 0, 
    borderBottomRightRadius: 0, 
    marginBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  menuIconCircle: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  menuTextContainer: { flex: 1 },
  menuTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  menuSubtitle: { fontSize: 13, color: '#666', marginTop: 2 },
  
  expandedContent: { 
    backgroundColor: '#FFFFFF', 
    padding: 18, 
    borderBottomLeftRadius: 20, 
    borderBottomRightRadius: 20, 
    marginBottom: 0, 
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderTopWidth: 0
  },
  
  activityItem: { marginBottom: 20 },
  timeText: { fontSize: 14, fontWeight: 'bold', color: '#555', marginBottom: 5 },
  activityCardContent: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 15, borderRadius: 15, borderWidth: 1, borderColor: '#eee' },
  activityIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  actTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  actSub: { fontSize: 12, color: '#777' },
  statusBadge: { backgroundColor: '#007AFF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  medItem: { marginBottom: 15 },
  medCardContent: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F8E9', padding: 15, borderRadius: 15 },
  medIconBig: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  medName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  medDosage: { fontSize: 13, color: '#666' },
  takenTag: { backgroundColor: '#1565C0', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 5 },
  takenTagText: { color: 'white', fontSize: 12 },
  radioEmpty: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#ccc', backgroundColor: 'white' },
  sosContainer: { flex: 1, backgroundColor: '#FAFAFA', alignItems: 'center', justifyContent: 'center' },
  sosHeaderText: { color: '#D32F2F', fontSize: 24, letterSpacing: 2, marginBottom: 50, fontWeight: 'bold' },
  sosMainButton: { alignItems: 'center', justifyContent: 'center', height: 350, width: 350 },
  sosButtonSolid: { width: 220, height: 220, borderRadius: 110, backgroundColor: '#D32F2F', justifyContent: 'center', alignItems: 'center' },
  sosText: { color: 'white', fontSize: 45, fontWeight: 'bold' },
  sosWaitText: { color: '#555', textAlign: 'center', marginTop: 20, fontSize: 16, lineHeight: 24 },
  sosCancelButton: { marginTop: 40, paddingVertical: 12, paddingHorizontal: 35, backgroundColor: '#EEEEEE', borderRadius: 25 },
  sosCancelText: { color: '#555', fontSize: 16, fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#F3E5F5', borderRadius: 20, padding: 20 },
  modalHeader: { flexDirection: 'row', backgroundColor: '#9C27B0', padding: 15, borderRadius: 15, alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  modalSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  modalQuestion: { fontSize: 18, textAlign: 'center', marginBottom: 25, color: '#333' },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 },
  actionCancel: { color: '#666', fontSize: 16 },
  actionConfirm: { color: '#9C27B0', fontSize: 16, fontWeight: 'bold' },
  bottomNav: { flexDirection: 'row', backgroundColor: 'white', paddingVertical: 10, paddingBottom: 20, justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#eee' },
  navItem: { alignItems: 'center' },
  navIconBg: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  activeNavBg: { backgroundColor: '#007AFF' },
  navText: { fontSize: 10, color: '#888' },
  activeNavText: { color: '#007AFF', fontWeight: 'bold' },
  successOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  successBox: { backgroundColor: 'white', padding: 30, borderRadius: 25, alignItems: 'center', width: 250, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10 },
  successText: { marginTop: 10, fontSize: 18, fontWeight: 'bold', color: '#4CAF50' },
});
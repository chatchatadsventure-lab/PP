//src/screens/nurse/Profile/ProfileScreen.js
import {
    View, Text, StyleSheet, Image, TouchableOpacity,
    ScrollView, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getNurseByUserId } from '../../../services/apiClient';
import { AuthContext } from '../../../contexts/AuthContext';
import React, { useState, useCallback, useContext } from 'react';
const DEFAULT_AVATAR = 'https://ui-avatars.com/api/?name=Nurse&background=73C7FF&color=fff&size=200';

const MenuItem = ({ icon, title, subtitle, onPress, showArrow = true }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.menuIconContainer}>
            <Ionicons name={icon} size={20} color="#2FA4E7" />
        </View>
        <View style={styles.menuTextContainer}>
            <Text style={styles.menuTitle}>{title}</Text>
            {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
        </View>
        {showArrow && <Ionicons name="chevron-forward" size={18} color="#CCC" />}
    </TouchableOpacity>
);

export default function ProfileScreen({ navigation }) {
    const [nurse, setNurse]       = useState(null);
    const [loading, setLoading]   = useState(true);
    const { logout } = useContext(AuthContext);

    const loadProfile = async () => {
        try {
            setLoading(true);
            const userId = await AsyncStorage.getItem('userId');
            if (!userId) return;
            const data = await getNurseByUserId(userId);
            setNurse(data);
        } catch (e) {
            console.warn('loadProfile error:', e.message);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(useCallback(() => { loadProfile(); }, []));

    const handleLogout = async () => {
        try {
            await AsyncStorage.multiRemove(['token', 'userId', 'userName', 'role', 'nurseId', 'elderlyId']);
            
            logout(); 
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2FA4E7" />
            </View>
        );
    }

    // ดึงข้อมูลจาก populated userId
    const name          = nurse?.userId?.name           || 'ไม่ระบุชื่อ';
    const email         = nurse?.userId?.email          || '-';
    const phone         = nurse?.userId?.phone          || '-';
    const profileImage  = nurse?.userId?.profileImage   || DEFAULT_AVATAR;
    const specialization = nurse?.specialization        || 'Registered Nurse';
    const yearsExp      = nurse?.yearsOfExperience      || 0;
    const patientCount  = nurse?.patientCount           || 0;
    const nurseId       = nurse?._id                    || '-';

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.topActions}>
                    <Text style={styles.headerLabel}>Profile</Text>
                </View>

                <View style={styles.profileInfo}>
                    <View style={styles.avatarWrapper}>
                        <Image
                            source={{ uri: profileImage }}
                            style={styles.avatar}
                            defaultSource={{ uri: DEFAULT_AVATAR }}
                        />
                    </View>
                    <Text style={styles.nurseName}>{name}</Text>
                    <Text style={styles.nurseRole}>{specialization}</Text>
                    <View style={styles.idBadge}>
                        <Text style={styles.idText}>ID: {String(nurseId).slice(-8).toUpperCase()}</Text>
                    </View>
                </View>
            </View>

            {/* Stats */}
            <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                    <Text style={styles.statValue}>{yearsExp}</Text>
                    <Text style={styles.statLabel}>Years Exp.</Text>
                </View>
                <View style={styles.statCard}>
                    <Text style={styles.statValue}>{patientCount}</Text>
                    <Text style={styles.statLabel}>Patients</Text>
                </View>
                <View style={styles.statCard}>
                    <Text style={styles.statValue}>
                        {nurse?.license?.licenseNumber ? '✓' : '-'}
                    </Text>
                    <Text style={styles.statLabel}>Licensed</Text>
                </View>
            </View>

            {/* Contact */}
            <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Contact Information</Text>
                <MenuItem icon="call-outline"     title="Phone"  subtitle={phone}  showArrow={false} />
                <MenuItem icon="mail-outline"     title="Email"  subtitle={email}  showArrow={false} />
                <MenuItem icon="medal-outline"    title="Specialization" subtitle={specialization} showArrow={false} />
            </View>



            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
                <Ionicons name="log-out-outline" size={20} color="#FF5252" style={{ marginRight: 8 }} />
                <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },

    header: {
        backgroundColor: 'white',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 40,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    topActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    headerLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },

    profileInfo: { alignItems: 'center' },
    avatarWrapper: { position: 'relative', marginBottom: 15 },
    avatar: {
        width: 100, height: 100, borderRadius: 50,
        borderWidth: 3, borderColor: '#73C7FF',
        backgroundColor: '#E3F2FD',
    },

    nurseName: { fontSize: 22, fontWeight: 'bold', color: '#333' },
    nurseRole: { fontSize: 14, color: '#2FA4E7', marginVertical: 4 },
    idBadge: { backgroundColor: '#F0F2F5', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
    idText: { fontSize: 12, color: '#666' },

    statsContainer: {
        flexDirection: 'row', justifyContent: 'space-between',
        paddingHorizontal: 20, marginTop: -25,
    },
    statCard: {
        backgroundColor: 'white', width: '30%', paddingVertical: 15,
        borderRadius: 20, alignItems: 'center',
        elevation: 6, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10,
    },
    statValue: { fontSize: 18, fontWeight: 'bold', color: '#2FA4E7' },
    statLabel: { fontSize: 11, color: '#999', marginTop: 4 },

    sectionCard: {
        backgroundColor: 'white', marginHorizontal: 20, marginTop: 20,
        borderRadius: 24, padding: 10, elevation: 2,
    },
    sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#333', marginLeft: 15, marginTop: 10, marginBottom: 5 },

    menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 15 },
    menuIconContainer: {
        width: 40, height: 40, borderRadius: 12,
        backgroundColor: '#F0F9FF', justifyContent: 'center', alignItems: 'center',
    },
    menuTextContainer: { flex: 1, marginLeft: 15 },
    menuTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
    menuSubtitle: { fontSize: 13, color: '#999', marginTop: 2 },

    logoutBtn: {
        flexDirection: 'row', backgroundColor: '#FFF5F5',
        marginHorizontal: 20, marginTop: 25, padding: 18,
        borderRadius: 20, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: '#FFE5E5',
    },
    logoutText: { color: '#FF5252', fontWeight: 'bold', fontSize: 16 },
});
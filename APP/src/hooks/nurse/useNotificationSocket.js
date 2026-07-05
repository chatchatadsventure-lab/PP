// src/hooks/nurse/useNotificationSocket.js
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    API_URL,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
} from '../../services/apiClient';

export function useNotificationSocket() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [callNurseAlerts, setCallNurseAlerts] = useState([]);
    const socketRef = useRef(null);

    const loadNotifications = async () => {
        try {
            const data = await getNotifications();
            const list = Array.isArray(data) ? data : [];
            setNotifications(list);
            // ✅ ไม่นับ sos และ call_caregiver เข้า badge
            setUnreadCount(
                list.filter(n => !n.isRead && !['sos', 'call_caregiver'].includes(n.type)).length
            );
        } catch (e) {
            console.warn('loadNotifications error:', e.message);
        }
    };

    const markAsRead = async (notificationId) => {
        try {
            await markNotificationRead(notificationId);
            await loadNotifications();
        } catch (e) {
            console.warn('markAsRead error:', e.message);
        }
    };

    const markAllAsRead = async () => {
        try {
            await markAllNotificationsRead();
            await loadNotifications();
        } catch (e) {
            console.warn('markAllAsRead error:', e.message);
        }
    };

    const dismissCallNurse = async (notificationId) => {
        try {
            await markNotificationRead(notificationId);
        } catch (e) {
            console.warn('dismissCallNurse markRead error:', e.message);
        }
        setCallNurseAlerts(prev => prev.filter(a => String(a._id) !== String(notificationId)));
        await loadNotifications();
    };

    useEffect(() => {
        let mounted = true;

        const init = async () => {
            await loadNotifications();

            const token = await AsyncStorage.getItem('token');
            if (!token) return;

            const socket = io(API_URL, {
                auth: { token },
                transports: ['websocket']
            });
            socketRef.current = socket;

            socket.on('newNotification', (data) => {
                if (!mounted) return;
                loadNotifications();

                if (data.type === 'call_caregiver') {
                    setCallNurseAlerts(prev => [...prev, data]);
                }
            });
        };

        init();

        return () => {
            mounted = false;
            socketRef.current?.disconnect();
        };
    }, []);

    return { notifications, unreadCount, markAsRead, markAllAsRead, loadNotifications, callNurseAlerts, dismissCallNurse };
}
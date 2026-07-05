// src/hooks/nurse/useSOSSocket.js
import { useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getActiveSOS, getAssignedElderly, getNurseByUserId, API_URL } from '../../services/apiClient';

export function useSOSSocket() {
    const [activeSOS, setActiveSOS] = useState([]);
    const myElderlyIdsRef = useRef([]);
    const socketRef = useRef(null);

    const filterMySOS = (sosList) => {
        if (!myElderlyIdsRef.current.length) return sosList;
        return sosList.filter(sos =>
            myElderlyIdsRef.current.includes(String(sos.elderly?._id || sos.elderly))
        );
    };

    const removeSOS = useCallback((sosId) => {
        setActiveSOS(prev => prev.filter(s => String(s._id) !== String(sosId)));
    }, []);

    useEffect(() => {
        let mounted = true;

        // ✅ clear ก่อนเสมอเมื่อ effect รัน (ป้องกัน state ค้างจาก session ก่อน)
        setActiveSOS([]);
        myElderlyIdsRef.current = [];

        const init = async () => {
            try {
                const token = await AsyncStorage.getItem('token');
                const userId = await AsyncStorage.getItem('userId');

                // ✅ ถ้าไม่มี token = logout แล้ว → ไม่ต้อง init
                if (!token || !userId) {
                    setActiveSOS([]);
                    return;
                }

                const nurseProfile = await getNurseByUserId(userId);
                const nurseId = nurseProfile._id;

                const elders = await getAssignedElderly(nurseId);
                myElderlyIdsRef.current = elders.map(e => String(e.id || e._id));

                const existing = await getActiveSOS();
                if (mounted) setActiveSOS(filterMySOS(existing || []));

                // ── Socket ──────────────────────────────────────────────
                const socket = io(API_URL, {
                    auth: { token },
                    transports: ['websocket'],
                });
                socketRef.current = socket;

                socket.on('sosAlert', (data) => {
                    if (!mounted) return;
                    const elderlyId = String(data.elderlyId);
                    if (
                        myElderlyIdsRef.current.length > 0 &&
                        !myElderlyIdsRef.current.includes(elderlyId)
                    ) return;

                    setActiveSOS(prev => {
                        const exists = prev.find(s => String(s._id) === String(data.sosId));
                        if (exists) return prev;
                        return [...prev, {
                            _id: data.sosId,
                            elderly: { _id: data.elderlyId },
                            status: 'active',
                        }];
                    });
                });

                socket.on('sosUpdated', (data) => {
                    if (!mounted) return;
                    setActiveSOS(prev => {
                        if (data.status === 'resolved') {
                            return prev.filter(s => String(s._id) !== String(data.sosId));
                        }
                        return prev.map(s =>
                            String(s._id) === String(data.sosId)
                                ? { ...s, status: data.status }
                                : s
                        );
                    });
                });

            } catch (e) {
                console.warn('useSOSSocket init error:', e.message);
            }
        };

        init();

        return () => {
            mounted = false;
            // ✅ disconnect socket และ clear state ตอน unmount
            socketRef.current?.disconnect();
            socketRef.current = null;
            setActiveSOS([]);
            myElderlyIdsRef.current = [];
        };
    }, []);

    return { activeSOS, removeSOS };
}
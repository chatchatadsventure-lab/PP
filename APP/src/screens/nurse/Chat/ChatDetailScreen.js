// src/screens/nurse/Chat/ChatDetailScreen.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, TextInput, FlatList, StyleSheet,
    TouchableOpacity, KeyboardAvoidingView, Platform,
    Image, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getChatMessages, sendChatMessage } from '../../../services/apiClient';

const ROLE_COLOR = { nurse: '#2FA4E7', relative: '#66BB6A', admin: '#AB47BC' };

const Avatar = ({ uri, name, size = 36 }) => {
    const initials = (name || '?')[0].toUpperCase();
    if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
    return (
        <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={styles.avatarInitials}>{initials}</Text>
        </View>
    );
};

const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'วันนี้';
    if (diffDays === 1) return 'เมื่อวาน';
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
};

export default function ChatDetailScreen({ route, navigation }) {
    const { roomId, name, avatar, role } = route.params;

    const [messages, setMessages]   = useState([]);
    const [msg, setMsg]             = useState('');
    const [loading, setLoading]     = useState(true);
    const [sending, setSending]     = useState(false);
    const [myUserId, setMyUserId]   = useState(null);
    const flatRef = useRef(null);
    const pollRef = useRef(null);

    const loadMessages = useCallback(async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            const uid = await AsyncStorage.getItem('userId');
            setMyUserId(uid);
            const data = await getChatMessages(roomId);
            setMessages(data);
        } catch (e) {
            console.warn('loadMessages error:', e.message);
        } finally {
            setLoading(false);
        }
    }, [roomId]);

    useEffect(() => {
        loadMessages();
        // poll ทุก 5 วินาที
        pollRef.current = setInterval(() => loadMessages(true), 5000);
        return () => clearInterval(pollRef.current);
    }, [loadMessages]);

    const scrollToBottom = () => {
        if (flatRef.current && messages.length > 0) {
            flatRef.current.scrollToEnd({ animated: true });
        }
    };

    const handleSend = async () => {
        const text = msg.trim();
        if (!text || sending) return;
        try {
            setSending(true);
            setMsg('');
            const sent = await sendChatMessage(roomId, text);
            setMessages(prev => [...prev, sent]);
            setTimeout(scrollToBottom, 100);
        } catch (e) {
            console.warn('sendMessage error:', e.message);
            setMsg(text); // คืนข้อความถ้า fail
        } finally {
            setSending(false);
        }
    };

    const roleColor = ROLE_COLOR[role] || '#999';

    const renderItem = ({ item, index }) => {
        const isMe = item.senderId === myUserId;
        const prevItem = messages[index - 1];

        // แสดง date separator เมื่อวันเปลี่ยน
        const showDateSep = !prevItem ||
            new Date(item.createdAt).toDateString() !== new Date(prevItem.createdAt).toDateString();

        return (
            <>
                {showDateSep && (
                    <View style={styles.dateSepRow}>
                        <View style={styles.dateSepLine} />
                        <Text style={styles.dateSepText}>{formatDate(item.createdAt)}</Text>
                        <View style={styles.dateSepLine} />
                    </View>
                )}
                <View style={[styles.msgGroup, isMe ? styles.msgGroupMe : styles.msgGroupOther]}>
                    {!isMe && <Avatar uri={avatar} name={name} size={32} />}
                    <View style={isMe ? styles.bubbleWrapMe : styles.bubbleWrapOther}>
                        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                            <Text style={[styles.bubbleText, isMe ? styles.textMe : styles.textOther]}>
                                {item.text}
                            </Text>
                        </View>
                        <Text style={[styles.msgTime, isMe ? styles.msgTimeMe : styles.msgTimeOther]}>
                            {formatTime(item.createdAt)}
                        </Text>
                    </View>
                    {isMe && <View style={{ width: 32 }} />}
                </View>
            </>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={0}
        >
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={22} color="#333" />
                </TouchableOpacity>
                <Avatar uri={avatar} name={name} size={38} />
                <View style={styles.headerInfo}>
                    <Text style={styles.headerName}>{name}</Text>
                    <Text style={[styles.headerRole, { color: roleColor }]}>
                        {role?.charAt(0).toUpperCase() + role?.slice(1) || ''}
                    </Text>
                </View>
            </View>

            {/* Messages */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#2FA4E7" />
                </View>
            ) : (
                <FlatList
                    ref={flatRef}
                    data={messages}
                    keyExtractor={item => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.chatList}
                    onContentSizeChange={scrollToBottom}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Ionicons name="chatbubble-outline" size={40} color="#DDD" />
                            <Text style={styles.emptyText}>เริ่มการสนทนา</Text>
                        </View>
                    }
                />
            )}

            {/* Input */}
            <View style={styles.inputArea}>
                    <TextInput
                        style={styles.input}
                        placeholder="พิมพ์ข้อความ..."
                        value={msg}
                        onChangeText={setMsg}
                        multiline
                        maxLength={500}
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, (!msg.trim() || sending) && styles.sendBtnDisabled]}
                        onPress={handleSend}
                        disabled={!msg.trim() || sending}
                    >
                        {sending
                            ? <ActivityIndicator size="small" color="white" />
                            : <Ionicons name="send" size={18} color="white" />
                        }
                    </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F6F9' },

    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 14,
        paddingTop: Platform.OS === 'ios' ? 56 : 40,
        paddingBottom: 14,
        backgroundColor: 'white',
        borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
        gap: 10,
    },
    backBtn: { padding: 4, marginRight: 2 },
    avatarFallback: { backgroundColor: '#2FA4E7', justifyContent: 'center', alignItems: 'center' },
    avatarInitials: { color: 'white', fontWeight: 'bold', fontSize: 14 },
    headerInfo: { flex: 1 },
    headerName: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
    headerRole: { fontSize: 12, marginTop: 1 },

    center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8, paddingBottom: 40 },
    emptyText: { fontSize: 14, color: '#BBB' },

    chatList: { padding: 16, paddingBottom: 24, flexGrow: 1 },

    // ── Date separator ────────────────────────────────────────────
    dateSepRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16, paddingHorizontal: 8 },
    dateSepLine: { flex: 1, height: 1, backgroundColor: '#E0E0E0' },
    dateSepText: { fontSize: 12, color: '#2FA4E7', marginHorizontal: 12, fontWeight: '500' },

    // ── Message group ─────────────────────────────────────────────
    msgGroup: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 10, gap: 8 },
    msgGroupMe: { justifyContent: 'flex-end' },
    msgGroupOther: { justifyContent: 'flex-start' },
    bubbleWrapMe: { alignItems: 'flex-end', maxWidth: '72%' },
    bubbleWrapOther: { alignItems: 'flex-start', maxWidth: '72%' },
    msgTime: { fontSize: 11, color: '#AAA', marginTop: 4 },
    msgTimeMe: { textAlign: 'right', marginRight: 4 },
    msgTimeOther: { textAlign: 'left', marginLeft: 4 },

    bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
    bubbleMe: { backgroundColor: '#2FA4E7', borderBottomRightRadius: 4 },
    bubbleOther: {
        backgroundColor: 'white', borderBottomLeftRadius: 4,
        elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4,
    },
    bubbleText: { fontSize: 15, lineHeight: 21 },
    textMe: { color: 'white' },
    textOther: { color: '#333' },

    inputArea: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 14, paddingVertical: 10,
        paddingBottom: Platform.OS === 'ios' ? 28 : 10,
        backgroundColor: 'white',
        borderTopWidth: 1, borderTopColor: '#EEE',
        gap: 10,
    },
    input: {
        flex: 1, backgroundColor: '#F3F4F6',
        borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10,
        fontSize: 15, maxHeight: 100,
    },
    sendBtn: {
        backgroundColor: '#2FA4E7',
        width: 42, height: 42, borderRadius: 21,
        justifyContent: 'center', alignItems: 'center',
    },
    sendBtnDisabled: { backgroundColor: '#B0D9F5' },
});
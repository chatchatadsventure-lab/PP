import React, { useEffect, useState, useContext, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Send } from 'lucide-react-native';
import { getMessages, getCurrentUserId } from '../../services/apiClient';
import { SocketContext } from '../../contexts/SocketContext';

function formatTime(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'วันนี้';
  if (d.toDateString() === yesterday.toDateString()) return 'เมื่อวาน';
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
}

function injectDateSeparators(messages) {
  const result = [];
  let lastDate = null;
  messages.forEach((msg) => {
    const msgDate = msg.createdAt ? new Date(msg.createdAt).toDateString() : null;
    if (msgDate && msgDate !== lastDate) {
      result.push({ _id: `sep_${msgDate}`, type: 'separator', date: msg.createdAt });
      lastDate = msgDate;
    }
    result.push({ ...msg, type: 'message' });
  });
  return result;
}

export default function ChatDetailScreen({ route }) {
  const { name, threadId } = route.params;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const socket = useContext(SocketContext);
  const flatListRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getMessages(threadId);
        if (mounted) setMessages(data);
      } catch (e) {
        if (mounted) setError(e.message);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [threadId]);

  useEffect(() => {
    if (!socket || !threadId) return;
    socket.emit('joinRoom', { chatRoomId: threadId });
    socket.on('newMessage', (msg) => {
      setMessages((prev) => {
        const exists = prev.some((m) => m._id && m._id === msg._id);
        if (exists) return prev;
        return [...prev, msg];
      });
      flatListRef.current?.scrollToEnd({ animated: true });
    });
    return () => { socket.off('newMessage'); };
  }, [socket, threadId]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || !socket) return;
    setInput('');
    socket.emit('sendMessage', { chatRoomId: threadId, text });
  };

  const myId = getCurrentUserId();

  const renderItem = ({ item }) => {
    if (item.type === 'separator') {
      return (
        <View style={styles.separatorRow}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>{formatDateLabel(item.date)}</Text>
          <View style={styles.separatorLine} />
        </View>
      );
    }
    const isMe = String(item.senderId) === String(myId);
    return (
      <View style={{ alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
        <View style={[styles.msgBox, isMe ? styles.myMsg : styles.otherMsg]}>
          <Text style={{ color: isMe ? '#fff' : '#1a3a5c', fontSize: 14 }}>{item.text}</Text>
        </View>
        <Text style={styles.timestamp}>{formatTime(item.createdAt)}</Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerName}>{name}</Text>
      </View>
      {loading && <Text style={{ padding: 16, color: '#90caf9' }}>กำลังโหลด...</Text>}
      {error && !loading && <Text style={{ padding: 16, color: '#f87171' }}>{error}</Text>}
      {!loading && (
        <FlatList
          ref={flatListRef}
          data={injectDateSeparators(messages)}
          keyExtractor={(item) => item._id || String(Math.random())}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: 16 }}
          renderItem={renderItem}
        />
      )}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder="พิมพ์ข้อความ..."
          placeholderTextColor="#90caf9"
          value={input}
          onChangeText={setInput}
          editable={!loading}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={loading}>
          <Send size={20} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#f5f5f5' },
  header:        { paddingHorizontal: 18, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  headerName:    { fontSize: 16, fontWeight: '800', color: '#1a3a5c' },
  msgBox:        { padding: 12, borderRadius: 18, maxWidth: '80%' },
  myMsg:         { backgroundColor: '#5BB8F5', borderBottomRightRadius: 4, elevation: 2, shadowColor: '#5BB8F5', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4 },
  otherMsg:      { backgroundColor: '#fff', borderBottomLeftRadius: 4, elevation: 2, shadowColor: '#5BB8F5', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4 },
  timestamp:     { fontSize: 11, color: '#90caf9', marginTop: 3, marginHorizontal: 4 },
  inputBar:      { flexDirection: 'row', padding: 12, backgroundColor: '#fff', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
  textInput:     { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 20, paddingHorizontal: 16, height: 42, marginRight: 10, fontSize: 14, color: '#1a3a5c', borderWidth: 1.5, borderColor: '#eeeeee' },
  sendBtn:       { backgroundColor: '#5BB8F5', width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', elevation: 3, shadowColor: '#5BB8F5', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 3 }, shadowRadius: 6 },
  separatorRow:  { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  separatorLine: { flex: 1, height: 1, backgroundColor: '#b3d9f7' },
  separatorText: { fontSize: 12, color: '#90caf9', marginHorizontal: 10, fontWeight: '600' },
});
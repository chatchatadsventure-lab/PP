import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

export const API_URL = API_BASE_URL; // ใช้ร่วมกันทั้ง 2 ฝั่ง

// ==========================================
// 1. STATE & HELPERS (ของฝั่งญาติ)
// ==========================================
let TOKEN = null;
let CURRENT_USER_ID = null;
let CURRENT_PATIENT_ID = null;

export function setAuthData(token, patientId, userId) {
  TOKEN = token;
  CURRENT_PATIENT_ID = patientId;
  CURRENT_USER_ID = userId;
  console.log("AUTH DATA RESTORED", { patientId, userId });
}

export function getCurrentUserId() { return CURRENT_USER_ID; }
export function getCurrentPatientId() { return CURRENT_PATIENT_ID; }

export function logout() {
  TOKEN = null;
  CURRENT_USER_ID = null;
  CURRENT_PATIENT_ID = null;
}

async function fetchJson(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data;
}

// ==========================================
// 2. HELPERS (ของฝั่งพยาบาล)
// ==========================================
const getAuthHeader = async () => {
  try {
    const token = await AsyncStorage.getItem('token');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
  } catch (error) {
    return {};
  }
};

function getTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

// ==========================================
// 3. AUTH / LOGIN (รวมร่างสมบูรณ์)
// ==========================================
export const loginUser = async (credentials) => {
  const response = await axios.post(`${API_URL}/api/auth/login`, credentials);
  if (response.data && response.data.token) {
    TOKEN = response.data.token;
    CURRENT_USER_ID = response.data.user._id;
    CURRENT_PATIENT_ID = response.data.user.elderlyId || response.data.user._id;
  }
  return response.data;
};
export const login = loginUser; // ทำ alias ไว้เผื่อญาติเรียกใช้ชื่อนี้

export const getNurseByUserIdWithToken = async (userId, token) => {
  const response = await axios.get(`${API_URL}/api/users/nurses/by-user/${userId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

// ==========================================
// 4. 🌟 SMART ROUTERS (ตัวสลับรางสำหรับชื่อฟังก์ชันที่ซ้ำกัน)
// ==========================================
export async function getActivities() {
  const role = await AsyncStorage.getItem('role');
  if (role === 'nurse' || role === 'caregiver') {
    try {
      const config = await getAuthHeader();
      const response = await axios.get(`${API_URL}/api/activity/all`, config);
      return response.data;
    } catch (e) { return []; }
  } else {
    if (!CURRENT_USER_ID) return [];
    return await fetchJson(`/api/relative/activities/${CURRENT_USER_ID}?date=${getTodayString()}`);
  }
}

export async function getNotifications() {
  const role = await AsyncStorage.getItem('role');
  if (role === 'nurse' || role === 'caregiver') {
    const config = await getAuthHeader();
    const res = await axios.get(`${API_URL}/api/notifications`, config);
    return Array.isArray(res.data) ? res.data : (res.data.notifications || []);
  } else {
    if (!CURRENT_USER_ID) return { notifications: [], unreadCount: 0 };
    try {
      const raw = await fetchJson(`/api/notifications`);
      if (Array.isArray(raw)) {
        const unreadCount = raw.filter(n => !n.isRead).length;
        return { notifications: raw, unreadCount };
      }
      const notifications = raw.notifications || [];
      const unreadCount   = raw.unreadCount ?? notifications.filter(n => !n.isRead).length;
      return { notifications, unreadCount };
    } catch (e) { return { notifications: [], unreadCount: 0 }; }
  }
}

export async function getChatRooms() {
  const role = await AsyncStorage.getItem('role');
  if (role === 'nurse' || role === 'caregiver') {
    const config = await getAuthHeader();
    const res = await axios.get(`${API_URL}/api/chat/rooms`, config);
    return res.data;
  } else {
    try {
      const rooms = await fetchJson('/api/chat/rooms');
      const contacts = await fetchJson('/api/chat/users');
      const contactMap = {};
      contacts.forEach(c => { contactMap[String(c.id)] = c; });
      return rooms.map(room => ({
        ...room,
        participants: (room.participants || []).map(p => {
          const uid = String(p.userId);
          const contact = contactMap[uid] || {};
          return {
            id: uid,
            name: contact.name || contact.username || 'Unknown',
            role: contact.role || (p.userModel === 'Admin' ? 'admin' : ''),
            profileImage: contact.profileImage || null,
            userModel: p.userModel,
          };
        })
      }));
    } catch (e) { return []; }
  }
}

export const markNotificationRead = async (id) => {
  const config = await getAuthHeader();
  const res = await axios.put(`${API_URL}/api/notifications/${id}/read`, {}, config);
  return res.data;
};

// ==========================================
// 5. NURSE SPECIFIC FUNCTIONS (ของพยาบาล)
// ==========================================
export const getNurseProfile = async (id) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/users/nurses/${id}`, config); return res.data; };
export const getNurseByUserId = async (userId) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/users/nurses/by-user/${userId}`, config); return res.data; };
export const getAssignedElderly = async (nurseId) => { try { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/elderlies/assigned/${nurseId}`, config); return res.data.map(item => ({ id: item._id, name: item.userId?.name || item.name || "ไม่ระบุชื่อ", image: item.userId?.profileImage || null, age: item.age, conditions: item.medicalConditions || [], allergies: item.diseaseAllergies || [], room: item.room || "-" })); } catch (error) { throw error; } };
export const createActivity = async (payload) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/activity`, payload, config); return res.data; };
export const deleteActivity = async (activityId) => { const config = await getAuthHeader(); return axios.delete(`${API_URL}/api/activity/${activityId}`, config); };
export const completeActivity = async (id) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/activities/complete/${id}`, {}, config); return res.data; };
export const updateActivity = async (id, data) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/activity/${id}`, data, config); return res.data; };
export const revertActivityToPending = async (id) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/activities/pending/${id}`, {}, config); return res.data; };
export const getActivitiesByElder = async (elderlyId) => { try { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/activity`, { params: { elderlyId }, headers: config.headers }); return res.data; } catch (e) { return []; } };
export const getMedications = async (elderlyId) => { if (!elderlyId) return []; try { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/medication`, { params: { elderlyId }, headers: config.headers }); return res.data; } catch (e) { return []; } };
export const createMedication = async (medData) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/medication`, medData, config); return res.data; };
export const deleteMedication = async (medId) => { const config = await getAuthHeader(); const res = await axios.delete(`${API_URL}/api/medication/${medId}`, config); return res.data; };
export const updateMedication = async (medId, medData) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/medication/${medId}`, medData, config); return res.data; };
export const updateMedStatus = async (id, status) => { const config = await getAuthHeader(); const path = status === 'Taken' ? 'taken' : 'missed'; const res = await axios.put(`${API_URL}/api/medication/${path}/${id}`, {}, config); return res.data; };
export const getActiveSOS = async () => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/sos/active`, config); return res.data; };
export const getSOSByElderly = async (elderlyId) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/sos/elderly/${elderlyId}`, config); return res.data; };
export const respondSOS = async (sosId) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/sos/${sosId}/respond`, {}, config); return res.data; };
export const resolveSOS = async (sosId, note = '') => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/sos/${sosId}/resolve`, { note }, config); return res.data; };
export const getSOSHistory = async () => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/sos/history`, config); return res.data; };
export const getElderlyById = async (elderlyId) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/users/elderly/${elderlyId}`, config); return res.data; };
export const updateElderlyTDEE = async (elderlyId, baseTDEE) => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/elderly/${elderlyId}/tdee`, { baseTDEE }, config); return res.data; };
export const getIngredients = async ({ category, search } = {}) => { try { const config = await getAuthHeader(); const params = {}; if (category) params.category = category; if (search) params.search = search; const res = await axios.get(`${API_URL}/api/ingredients`, { params, headers: config.headers }); return res.data; } catch (e) { return []; } };
export const createMeal = async (mealData) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/meals`, mealData, config); return res.data; };
export const getMeals = async (elderlyId, date) => { try { const config = await getAuthHeader(); const params = {}; if (elderlyId) params.elderlyId = elderlyId; if (date) params.date = date; const res = await axios.get(`${API_URL}/api/meals`, { params, headers: config.headers }); return res.data; } catch (e) { return []; } };
export const createCareReport = async (data) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/care-reports`, data, config); return res.data; };
export const getCareReports = async (elderlyId) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/care-reports/${elderlyId}`, config); return res.data; };
export const getChatUsers = async () => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/chat/users`, config); return res.data; };
export const createOrGetRoom = async (targetUserId, targetModel = 'User') => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/chat/room`, { targetUserId, targetModel }, config); return res.data; };
export const getChatMessages = async (roomId) => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/chat/messages/${roomId}`, config); return res.data; };
export const sendChatMessage = async (chatRoomId, text) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/chat/message`, { chatRoomId, text }, config); return res.data; };
export const markAllNotificationsRead = async () => { const config = await getAuthHeader(); const res = await axios.put(`${API_URL}/api/notifications/read-all`, {}, config); return res.data; };
export const getCallNurseHistory = async () => { const config = await getAuthHeader(); const res = await axios.get(`${API_URL}/api/notifications/call-history`, config); return res.data; };
export const saveFCMToken = async (token) => { const config = await getAuthHeader(); const res = await axios.post(`${API_URL}/api/save-fcm-token`, { token }, config); return res.data; };

// ==========================================
// 6. RELATIVE SPECIFIC FUNCTIONS (ของญาติ)
// ==========================================
export async function getReports(date) { if (!CURRENT_USER_ID) return { summary: { total: 0, completed: 0 }, tasks: [] }; const query = date ? `?date=${date}` : ''; try { return await fetchJson(`/api/relative/daily-report/${CURRENT_USER_ID}${query}`); } catch (e) { return await fetchJson(`/api/relative/reports/activities/${CURRENT_USER_ID}`); } }
export async function getTodayTDEE() { if (!CURRENT_USER_ID) return { tdeeSummary: { baseTDEE: 0, totalBurned: 0, dailyTDEE: 0, consumed: 0, remaining: 0, isOver: false, percentage: 0 }, mealSummary: { breakfast: false, lunch: false, dinner: false, mealsCompleted: 0, totalCalories: 0 } }; try { const data = await fetchJson(`/api/relative/daily-report/${CURRENT_USER_ID}?date=${getTodayString()}`); return { tdeeSummary: data.tdeeSummary || {}, mealSummary: data.mealSummary || {} }; } catch (e) { return { tdeeSummary: { baseTDEE: 0, totalBurned: 0, dailyTDEE: 0, consumed: 0, remaining: 0, isOver: false, percentage: 0 }, mealSummary: { breakfast: false, lunch: false, dinner: false, mealsCompleted: 0, totalCalories: 0 } }; } }
export async function getHomeSummary() { if (!CURRENT_USER_ID) return { calories: 0, profile: { name: 'OldieCare' } }; return await fetchJson(`/api/relative/home-summary/${CURRENT_USER_ID}?date=${getTodayString()}`); }
export async function getMedication() { if (!CURRENT_PATIENT_ID) return []; return await fetchJson(`/api/medication?elderlyId=${CURRENT_PATIENT_ID}&date=${getTodayString()}`); }
export async function getChatContacts() { try { return await fetchJson('/api/chat/users'); } catch (e) { return []; } }
export async function startChatRoom(targetUserId, targetModel = 'User') { return await fetchJson('/api/chat/room', { method: 'POST', body: JSON.stringify({ targetUserId: String(targetUserId), targetModel }) }); }
export async function getMessages(threadId) { if (!threadId) return []; try { return await fetchJson(`/api/chat/messages/${threadId}`); } catch (e) { return []; } }
export async function sendMessage(threadId, text) { return await fetchJson('/api/chat/message', { method: 'POST', body: JSON.stringify({ chatRoomId: threadId, text }) }); }
export async function submitEvaluation(elderlyId, rating, comment = '') { return await fetchJson('/api/evaluations', { method: 'POST', body: JSON.stringify({ elderly: elderlyId, rating, comment }) }); }
export async function getEvaluations(elderlyId) { if (!elderlyId) return { total: 0, avgRating: 0, evaluations: [] }; try { return await fetchJson(`/api/evaluations/${elderlyId}`); } catch (e) { return { total: 0, avgRating: 0, evaluations: [] }; } }
export async function getSosStatus(elderlyId) { if (!elderlyId) return { hasSOS: false, sos: null }; try { return await fetchJson(`/api/sos/elderly/${elderlyId}`); } catch (e) { return { hasSOS: false, sos: null }; } }
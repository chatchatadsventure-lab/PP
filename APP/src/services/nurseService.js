// src/services/nurseService.js
import { USE_MOCK } from '../utils/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    getActivities,
    deleteActivity,
    getAssignedElderly,
    createActivity,
    getMedications,
    updateMedStatus as apiUpdateMedStatus,
    updateMedication as apiUpdateMedication,
    deleteMedication,
    createMedication
} from './apiClient';

// helper ดึง nurseId จาก token ที่ login เก็บไว้
const getNurseIdFromStorage = async () => {
    const nurseId = await AsyncStorage.getItem('nurseId');
    return nurseId;
};


// 1. ฟังก์ชันดึงรายชื่อผู้สูงอายุที่ได้รับมอบหมาย
export async function getAssignedElders() {
    try {
        const nurseId = await getNurseIdFromStorage();
        if (!nurseId) throw new Error("ไม่พบข้อมูลพยาบาล กรุณา Login ใหม่");
        return await getAssignedElderly(nurseId);
    } catch (error) {
        console.error("Service Error (getAssignedElders):", error);
        throw error;
    }
}

// 2. ฟังก์ชันดึงงานตาม ID ผู้สูงอายุ
export async function getTasksByElderId(elderId) {
    try {
        const nurseId = await getNurseIdFromStorage();
        if (!nurseId) throw new Error("ไม่พบข้อมูลพยาบาล กรุณา Login ใหม่");

        const [allActivities, assignedElders] = await Promise.all([
            getActivities(),
            getAssignedElderly(nurseId) //  ใช้ nurseId จริง
        ]);

        const assignedElderIds = new Set(
            assignedElders.map(e => String(e._id || e.id))
        );

        const filtered = allActivities.filter(item => {
            const itemElderlyId = item.elderly?._id
                ? String(item.elderly._id)
                : String(item.elderly);

            // ถ้ามี elderId ให้กรองเฉพาะคนนั้น ถ้าไม่มีให้แสดงทุกคนที่ Assign
            if (elderId) {
                return itemElderlyId === String(elderId);
            }
            return assignedElderIds.has(itemElderlyId); // ✅ กรองเฉพาะคนที่ Assign
        });

        return filtered.map(task => {
            const elder = assignedElders.find(e =>
                String(e._id || e.id) === String(
                    task.elderly?._id || task.elderly
                )
            );
            return {
                id: task._id,
                activityId: task._id,
                _id: task._id,
                title: task.topic || 'No Title',
                time: task.startTime || '--:--',
                endTime: task.endTime,
                completed: task.status === 'Completed',
                elderName: elder ? elder.name : 'ทั่วไป',
                elderlyId: task.elderly
            };
        });
    } catch (error) {
        console.error("Service Error (getTasksByElderId):", error);
        throw error;
    }
}

export async function updateMedStatus(medId, status) {
    if (USE_MOCK) return true;
    try {
        await apiUpdateMedStatus(medId, status);
        return true;
    } catch (error) {
        console.error("Update Med Status Error:", error);
        throw error;
    }
}

// 3. ฟังก์ชันจัดการงาน (เพิ่ม/ลบ)
export async function addTask(taskData) {
    if (USE_MOCK) return { id: Date.now().toString(), ...taskData };
    try {
        return await createActivity(taskData);
    } catch (error) {
        console.error("Service Error (addTask):", error);
        throw error;
    }
}

export async function deleteTask(taskId) {
    if (USE_MOCK) return true;
    try {
        await deleteActivity(taskId);
        return true;
    } catch (error) {
        console.error("Delete Error:", error);
        throw error;
    }
}

// 4. ฟังก์ชันดึงข้อมูลยาและการจัดการยา
export async function getMeds(elderId) {
    if (USE_MOCK) {
        return [{ id: 'm1', name: 'Lisinopril', dose: '10mg', time: '08:00 AM', status: 'Upcoming' }];
    }
    try {
        //  ส่ง elderId ไปด้วยเสมอ
        if (!elderId) return [];

        const allMeds = await getMedications(elderId);

        return allMeds.map(item => ({
            id: item._id,
            name: item.name,
            dose: `${item.quantity || ''} ${item.unit || ''}`,
            time: item.time || '--:--',
            status: item.status || 'Upcoming',
            elderlyId: item.elderly
        }));
    } catch (error) {
        console.error("Service Error (getMeds):", error);
        return [];
    }
}

//  5. ฟังก์ชันเพิ่มข้อมูลยาใหม่ (สำหรับหน้า AddMedScreen.js)
export async function addMedication(medData) {
    if (USE_MOCK) return { id: Date.now().toString(), ...medData };
    try {
        // ส่งข้อมูลไปที่ Backend เพื่อบันทึกลงคอลเลกชัน medications
        return await createMedication(medData);
    } catch (error) {
        console.error("Service Error (addMedication):", error);
        throw error;
    }
}

export async function updateMedication(medId, medData) {
    if (USE_MOCK) return { id: medId, ...medData };
    try {
        return await apiUpdateMedication(medId, medData);
    } catch (error) {
        console.error("Update Med Error:", error);
        throw error;
    }
}

export async function deleteMed(medId) {
    if (USE_MOCK) return true;
    try {
        await deleteMedication(medId);
        return true;
    } catch (error) {
        console.error("Delete Med Error:", error);
        throw error;
    }
}

export async function getAllAssignedMeds() {
    try {
        const nurseId = await getNurseIdFromStorage();
        if (!nurseId) throw new Error("ไม่พบข้อมูลพยาบาล");

        const assignedElders = await getAssignedElderly(nurseId);

        // ดึงยาของทุกคนพร้อมกัน
        const allMedsResults = await Promise.all(
            assignedElders.map(e =>
                getMedications(e.id).then(meds =>
                    meds.map(item => ({ ...item, _elderName: e.name })) // ✅ แนบชื่อไว้
                )
            )
        );

        return allMedsResults.flat().map(item => ({
            id: item._id,
            name: item.name,
            dose: `${item.quantity || ''} ${item.unit || ''}`,
            time: item.time || '--:--',
            status: item.status || 'Upcoming',
            elderlyId: item.elderly,
            elderName: item._elderName || 'ไม่ระบุ'
        }));
    } catch (error) {
        console.error("getAllAssignedMeds Error:", error);
        return [];
    }
}
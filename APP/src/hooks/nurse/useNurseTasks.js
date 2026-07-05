// src/hooks/nurse/useNurseTasks.js
import { useState, useCallback, useEffect } from 'react';
import { getTasksByElderId } from '../../services/nurseService';

export function useNurseTasks(elderId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getTasksByElderId(elderId || null);

      const formattedData = (data || []).map(item => ({
        id:
          item._id ??
          item.id ??
          `${item.elderly || 'unknown'}-${item.startTime || Date.now()}`,

        activityId: item._id,
        title: item.title || item.topic || 'No Title',
        time: item.time || item.startTime || '--:--',
        endTime: item.endTime || '',
        completed: item.completed !== undefined
          ? item.completed
          : item.status === 'Completed',

        elderName: item.elderName || 'ทั่วไป',
        elderlyId: item.elderlyId || item.elderly,

        originalData: item
      }));

      // ✅ เรียงตามเวลา เช้า → บ่าย → เย็น
      const sorted = formattedData.sort((a, b) => {
        const toMin = t => {
          const [h, m] = (t || '00:00').split(':').map(Number);
          return h * 60 + m;
        };
        return toMin(a.time) - toMin(b.time);
      });

      setTasks(sorted);
    } catch (e) {
      console.error("Load Tasks Error:", e);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [elderId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const toggleTaskStatus = (taskId) => {
    setTasks(prev => prev.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  return { tasks, loading, loadTasks, toggleTaskStatus };
}
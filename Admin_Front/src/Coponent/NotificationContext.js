import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";

const API_URL = "https://se-project-oldiecare.onrender.com";

const NotificationContext = createContext(null);

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  // notifications: [{ id, senderId, senderName, senderImage, senderRole, message, chatRoomId, timestamp, read }]
  const [notifications, setNotifications] = useState(() => {
    try { return JSON.parse(localStorage.getItem("chat_notifications") || "[]"); } catch { return []; }
  });

  // repliedRooms: Set of chatRoomIds that admin has replied to
  const [repliedRooms, setRepliedRooms] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("replied_rooms") || "[]")); } catch { return new Set(); }
  });

  const socketRef = useRef(null);

  // Persist notifications to localStorage
  useEffect(() => {
    localStorage.setItem("chat_notifications", JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem("replied_rooms", JSON.stringify([...repliedRooms]));
  }, [repliedRooms]);

  // Socket connection
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let payload;
    try { payload = JSON.parse(atob(token.split(".")[1])); } catch { return; }
    const adminId = payload.userId;

    if (socketRef.current) socketRef.current.disconnect();

    socketRef.current = io(API_URL, { auth: { token } });
    socketRef.current.emit("join", adminId);

    socketRef.current.on("newMessage", async (msg) => {
      // Don't notify if the message is from the admin themselves
      if (msg.senderId?.toString() === adminId?.toString()) return;

      // Fetch sender info if not already in message
      let senderName = msg.senderName || "Unknown";
      let senderImage = msg.senderImage || null;
      let senderRole = msg.senderRole || "";

      if (!msg.senderName) {
        try {
          const res = await fetch(`${API_URL}/api/chat/rooms`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const rooms = await res.json();
            const room = rooms.find(
              (r) => (r._id || r.id)?.toString() === msg.chatRoomId?.toString()
            );
            if (room) {
              const other = room.participants?.find(
                (p) => p.userId?.toString() !== adminId?.toString()
              );
              if (other) {
                senderName = other.name || other.username || "Unknown";
                senderImage = other.profileImage || null;
                senderRole = other.role || "";
              }
            }
          }
        } catch (e) { console.error(e); }
      }

      const newNotif = {
        id: `${msg.chatRoomId}_${Date.now()}`,
        senderId: msg.senderId,
        senderName,
        senderImage,
        senderRole,
        message: msg.text,
        chatRoomId: msg.chatRoomId,
        timestamp: new Date().toISOString(),
        read: false,
      };

      setNotifications((prev) => {
        // Keep only the latest notification per room (update if exists)
        const filtered = prev.filter((n) => n.chatRoomId?.toString() !== msg.chatRoomId?.toString());
        return [newNotif, ...filtered].slice(0, 20);
      });

      // Remove from replied rooms since new message arrived
      setRepliedRooms((prev) => {
        const next = new Set(prev);
        next.delete(msg.chatRoomId?.toString());
        return next;
      });
    });

    return () => { socketRef.current?.disconnect(); };
  }, []);

  // Mark as replied (called when admin sends a message in a room)
  const markReplied = useCallback((chatRoomId) => {
    const roomIdStr = chatRoomId?.toString();
    setRepliedRooms((prev) => new Set([...prev, roomIdStr]));
    // Remove notification for this room
    setNotifications((prev) => prev.filter((n) => n.chatRoomId?.toString() !== roomIdStr));
  }, []);

  // Mark notification as read (opened dropdown)
  const markRead = useCallback((notifId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  // Unread = notifications where room has NOT been replied to and not read
  const unreadNotifications = notifications.filter(
    (n) => !repliedRooms.has(n.chatRoomId?.toString())
  );

  const unreadCount = unreadNotifications.filter((n) => !n.read).length;

  // Rooms with new unread messages (for Chat page red dot)
  const unreadRoomIds = new Set(
    unreadNotifications.filter((n) => !n.read).map((n) => n.chatRoomId?.toString())
  );

  return (
    <NotificationContext.Provider
      value={{
        notifications: unreadNotifications,
        unreadCount,
        unreadRoomIds,
        markReplied,
        markRead,
        markAllRead,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
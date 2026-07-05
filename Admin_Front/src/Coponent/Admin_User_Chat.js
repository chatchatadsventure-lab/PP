// src/screens/admin/Chat/AdminUserChat.js
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";
import { io } from "socket.io-client";
import { useNotifications } from "./NotificationContext";

const API_URL = "https://se-project-oldiecare.onrender.com";

const sortRooms = (rooms) =>
  [...rooms].sort((a, b) => {
    if (!a.updatedAt) return 1;
    if (!b.updatedAt) return -1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

const getDateKey = (dateStr) => {
  const d = new Date(dateStr);
  return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
};

const getDateLabel = (dateStr) => {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const fmt = (date) =>
    date.toLocaleDateString("th-TH", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
  if (isSameDay(d, today)) return "วันนี้  " + fmt(d);
  if (isSameDay(d, yesterday)) return "เมื่อวาน  " + fmt(d);
  return fmt(d);
};

const getImageUrl = (imagePath) => {
  if (!imagePath) return "https://i.pravatar.cc/150";
  if (imagePath.startsWith("http")) return imagePath;
  return `${API_URL}/${imagePath}`;
};

const AdminUserChat = () => {
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const selectedRoomRef = useRef(null);
  const currentUserIdRef = useRef(null);
  const chatUsersRef = useRef([]);       // ref สำหรับ polling room list (ไม่ trigger re-render)
  const navigate = useNavigate();

  const { markReplied, unreadRoomIds } = useNotifications();

  const [activeTab, setActiveTab] = useState("all");
  const [searchName, setSearchName] = useState("");
  const [adminData, setAdminData] = useState(null);
  const [chatUsers, setChatUsers] = useState([]);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [chatRooms, setChatRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => { selectedRoomRef.current = selectedRoom; }, [selectedRoom]);
  useEffect(() => { currentUserIdRef.current = currentUserId; }, [currentUserId]);
  useEffect(() => { chatUsersRef.current = chatUsers; }, [chatUsers]);

  // ── selectRoom: clear → load → join → markRead ──
  const selectRoom = useCallback((room) => {
    const roomId = room._id || room.id;
    setSelectedRoom(room);
    setMessages([]);
    setLoadingMessages(true);

    const token = localStorage.getItem("token");
    fetch(`${API_URL}/api/chat/messages/${roomId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => { setMessages(data); setLoadingMessages(false); })
      .catch((err) => { console.error("fetchMessages error:", err); setLoadingMessages(false); });

    socketRef.current?.emit("joinRoom", { chatRoomId: roomId });
    markReplied(roomId);
  }, [markReplied]);

  // ── Socket setup + receiveMessage ──
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    socketRef.current = io(API_URL, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current.on("connect", () => console.log("Socket connected:", socketRef.current.id));
    socketRef.current.on("disconnect", (reason) => console.warn("Socket disconnected:", reason));

    socketRef.current.on("receiveMessage", (msg) => {
      const incomingRoomId = msg.chatRoomId?.toString();
      const activeRoomId = (selectedRoomRef.current?._id || selectedRoomRef.current?.id)?.toString();

      if (activeRoomId && activeRoomId === incomingRoomId) {
        setMessages((prev) => {
          const isOwn = msg.senderId?.toString() === currentUserIdRef.current?.toString();
          if (isOwn) {
            const withoutTemps = prev.filter((m) => !m._id?.startsWith("temp_"));
            if (withoutTemps.some((m) => m._id === msg._id)) return withoutTemps;
            return [...withoutTemps, msg];
          }
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }

      setChatRooms((prev) =>
        sortRooms(
          prev.map((room) =>
            (room._id || room.id)?.toString() === incomingRoomId
              ? { ...room, lastMessage: msg.text, updatedAt: msg.createdAt }
              : room
          )
        )
      );
    });

    return () => { socketRef.current?.disconnect(); };
  }, []);

  // ── POLLING 1: messages ของห้อง active ทุก 5 วิ (fallback กรณี socket หลุด) ──
  useEffect(() => {
    if (!selectedRoom) return;
    const roomId = selectedRoom._id || selectedRoom.id;

    const poll = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/api/chat/messages/${roomId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();

        setMessages((prev) => {
          // เปรียบเทียบก่อน — ถ้าไม่มีอะไรใหม่ return prev เดิม → ไม่ re-render → ไม่กระพิบ
          if (
            prev.length === data.length &&
            prev[prev.length - 1]?._id === data[data.length - 1]?._id
          ) {
            return prev;
          }
          // มีข้อความใหม่จริงๆ — กรอง temp ออกแล้วใส่ของจริงแทน
          const realMessages = data.filter((m) => !m._id?.startsWith("temp_"));
          return realMessages;
        });
      } catch {
        // silent fail
      }
    };

    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [selectedRoom]);

  // ── POLLING 2: room list ทุก 10 วิ (sync lastMessage + จัดเรียงใหม่) ──
  useEffect(() => {
    const pollRooms = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_URL}/api/chat/rooms`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const roomsData = await res.json();

        // enrich ด้วย chatUsersRef (ไม่ต้อง depend on chatUsers state)
        const usersData = chatUsersRef.current;
        const enriched = roomsData.map((r) => ({
          ...r,
          participants: r.participants.map((p) => {
            if (p.name) return p;
            const match = usersData.find(
              (u) => u.id?.toString() === p.userId?.toString() || u._id?.toString() === p.userId?.toString()
            );
            if (match) return { ...p, name: match.name, role: match.role, profileImage: match.profileImage };
            return p;
          }),
        }));

        setChatRooms((prev) => {
          // เปรียบเทียบ lastMessage ของทุกห้อง — ถ้าเหมือนเดิมหมด ไม่ set ใหม่
          const hasChanges = enriched.some((newRoom) => {
            const oldRoom = prev.find(
              (r) => (r._id || r.id)?.toString() === (newRoom._id || newRoom.id)?.toString()
            );
            return !oldRoom || oldRoom.lastMessage !== newRoom.lastMessage || oldRoom.updatedAt !== newRoom.updatedAt;
          });

          if (!hasChanges && prev.length === enriched.length) return prev; // ไม่กระพิบ
          return sortRooms(enriched);
        });
      } catch {
        // silent fail
      }
    };

    const interval = setInterval(pollRooms, 10000);
    return () => clearInterval(interval);
  }, []);

  const enrichRooms = (roomsData, usersData) =>
    roomsData.map((r) => ({
      ...r,
      participants: r.participants.map((p) => {
        if (p.name) return p;
        const match = usersData.find(
          (u) => u.id?.toString() === p.userId?.toString() || u._id?.toString() === p.userId?.toString()
        );
        if (match) return { ...p, name: match.name, role: match.role, profileImage: match.profileImage };
        return p;
      }),
    }));

  // ── Init ──
  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const adminId = payload.userId;
      setCurrentUserId(adminId);
      currentUserIdRef.current = adminId;

      const usersRes = await fetch(`${API_URL}/api/chat/users`, { headers: { Authorization: `Bearer ${token}` } });
      let usersData = [];
      if (usersRes.ok) { usersData = await usersRes.json(); setChatUsers(usersData); }

      const [roomsRes, adminRes] = await Promise.all([
        fetch(`${API_URL}/api/chat/rooms`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/admins/${adminId}`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (roomsRes.ok) {
        const roomsData = await roomsRes.json();
        setChatRooms(sortRooms(enrichRooms(roomsData, usersData)));
        setLoadingRooms(false);
      }
      if (adminRes.ok) { const data = await adminRes.json(); setAdminData(data); }
    };
    init();
  }, []); 
  
  useEffect(() => {
    if (!socketRef.current || chatRooms.length === 0) return;
    chatRooms.forEach((room) => {
      const roomId = room._id || room.id;
      if (roomId) socketRef.current.emit("joinRoom", { chatRoomId: roomId });
    });
  }, [chatRooms]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startChat = async (targetUserId, targetModel) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/chat/room`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ targetUserId, targetModel }),
      });
      if (!res.ok) return;
      const room = await res.json();
      const roomsRes = await fetch(`${API_URL}/api/chat/rooms`, { headers: { Authorization: `Bearer ${token}` } });
      if (roomsRes.ok) {
        const roomsData = await roomsRes.json();
        const enrichedRooms = enrichRooms(roomsData, chatUsers);
        setChatRooms(sortRooms(enrichedRooms));
        const roomId = room._id || room.id;
        const newSelected = enrichedRooms.find((r) => (r._id || r.id)?.toString() === roomId?.toString());
        if (newSelected) selectRoom(newSelected);
      }
    } catch (err) { console.error(err); }
  };

  const getOtherUser = (room) => {
    if (!room?.participants) return null;
    const other = room.participants.find((p) => p.userId?.toString() !== currentUserId);
    if (!other) return null;
    if (other.name) return other;
    const enriched = chatUsers.find(
      (u) => u.id?.toString() === other.userId?.toString() || u._id?.toString() === other.userId?.toString()
    );
    return enriched || other;
  };

  const filteredRooms = chatRooms.filter((room) => {
    const other = getOtherUser(room);
    if (!other) return false;
    if (activeTab === "nurse" && other.role !== "nurse") return false;
    if (activeTab === "relative" && other.role !== "relative") return false;
    if (searchName.trim() !== "") return other.name?.toLowerCase().includes(searchName.toLowerCase());
    return true;
  });

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedRoom || !socketRef.current) return;
    const messageText = newMessage.trim();
    const roomId = selectedRoom._id || selectedRoom.id;
    setNewMessage("");
    setMessages((prev) => [...prev, {
      _id: "temp_" + Date.now(), chatRoomId: roomId,
      senderId: currentUserId, text: messageText, createdAt: new Date().toISOString(),
    }]);
    socketRef.current.emit("sendMessage", { chatRoomId: roomId, text: messageText });
    setChatRooms((prev) =>
      sortRooms(
        prev.map((room) =>
          (room._id || room.id)?.toString() === roomId?.toString()
            ? { ...room, lastMessage: messageText, updatedAt: new Date().toISOString() }
            : room
        )
      )
    );
    markReplied(roomId);
  };

  const renderMessages = () => {
    const result = [];
    let lastDateKey = null;
    messages.forEach((msg) => {
      const dateKey = msg.createdAt ? getDateKey(msg.createdAt) : null;
      const isMe = currentUserId && msg.senderId?.toString() === currentUserId;
      const isTemp = msg._id?.startsWith("temp_");

      if (dateKey && dateKey !== lastDateKey) {
        lastDateKey = dateKey;
        result.push(
          <div key={"divider-" + dateKey} style={{ display: "flex", alignItems: "center", gap: 10, margin: "16px 0 10px" }}>
            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", background: "var(--surface)", padding: "3px 12px", borderRadius: 20, border: "1px solid var(--border)", whiteSpace: "nowrap", fontFamily: "Nunito, sans-serif" }}>
              {getDateLabel(msg.createdAt)}
            </span>
            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
          </div>
        );
      }

      result.push(
        <div key={msg._id} style={{ display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start", marginBottom: 8, opacity: isTemp ? 0.6 : 1, transition: "opacity 0.2s ease" }}>
          <div style={{ maxWidth: "65%", padding: "10px 14px", borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px", background: isMe ? "var(--primary)" : "var(--surface-2)", color: isMe ? "#fff" : "var(--text-primary)", fontSize: 14, lineHeight: 1.5, border: isMe ? "none" : "1px solid var(--border)", boxShadow: isMe ? "var(--shadow-primary)" : "var(--shadow-sm)", fontFamily: "Nunito, sans-serif" }}>
            {msg.text}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3, marginLeft: isMe ? 0 : 4, marginRight: isMe ? 4 : 0, display: "flex", alignItems: "center", gap: 4 }}>
            {msg.createdAt && new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            {isTemp && isMe && <i className="fa-solid fa-clock" style={{ fontSize: 9, opacity: 0.5 }} />}
          </div>
        </div>
      );
    });
    return result;
  };

  const otherUser = selectedRoom ? getOtherUser(selectedRoom) : null;

  const roleColor = (role) => {
    if (role === "nurse") return { color: "var(--primary)", bg: "var(--primary-light)" };
    if (role === "relative") return { color: "var(--amber)", bg: "var(--amber-light)" };
    return { color: "var(--text-muted)", bg: "var(--surface-2)" };
  };

  const navItems = [
    { icon: "fa-chart-line",   label: "Dashboard", path: "/Dashboard" },
    { icon: "fa-people-group", label: "Users",     path: "/User",    active: true },
    { icon: "fa-chart-bar",    label: "Reports",   path: "/Report" },
    { icon: "fa-tasks",        label: "Tasks",     path: "/Task" },
    { icon: "fa-cog",          label: "Setting",   path: "/Setting" },
  ];

  return (
    <div className="admin-chat-wrapper" style={{ display: "flex", flexDirection: "column", height: "100vh", background: "var(--bg)", overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box">
            <img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} />
          </div>
          <div>Admin Chat</div>
        </div>
        <div className="topbar-right">
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info">
            <div className="name">{adminData?.username || "Loading..."}</div>
            <div className="role">Administrator</div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="sidebar">
          {navItems.map((item) => (
            <div key={item.label} className={`menu-item${item.active ? " active" : ""}`} onClick={() => navigate(item.path)} style={{ cursor: "pointer" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`} /></span>
              {item.label}
            </div>
          ))}
        </div>

        <div className="content" style={{ padding: "16px", gap: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "16px", height: "100%", minHeight: 0 }}>

            {/* ── Left Panel ── */}
            <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ padding: "16px 16px 12px", borderBottom: "1px solid var(--border)", background: "linear-gradient(135deg, var(--primary-light), var(--surface))" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button onClick={() => navigate("/User")} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)", transition: "var(--transition)" }}>
                      <i className="fa-solid fa-arrow-left" style={{ fontSize: 13 }} />
                    </button>
                    <span style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 16, color: "var(--text-primary)" }}>Messages</span>
                  </div>
                  <button onClick={() => setShowNewChatModal(true)} style={{ background: "var(--primary)", color: "white", border: "none", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-primary)", transition: "var(--transition)", fontSize: 14 }}>
                    <i className="fa-solid fa-plus" />
                  </button>
                </div>
                <div style={{ display: "flex", alignItems: "center", background: "var(--surface)", borderRadius: 8, padding: "7px 10px", gap: 8, border: "1px solid var(--border)" }}>
                  <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--text-muted)", fontSize: 12 }} />
                  <input type="text" placeholder="Search name..." value={searchName} onChange={(e) => setSearchName(e.target.value)}
                    style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, width: "100%", color: "var(--text-primary)", fontFamily: "Nunito, sans-serif" }} />
                </div>
              </div>

              <div style={{ display: "flex", gap: 6, padding: "10px 12px 8px", borderBottom: "1px solid var(--border)" }}>
                {["all", "nurse", "relative"].map((t) => (
                  <button key={t} onClick={() => setActiveTab(t)} style={{ flex: 1, padding: "6px 4px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "var(--transition)", background: activeTab === t ? "var(--primary)" : "var(--surface-2)", color: activeTab === t ? "#fff" : "var(--text-muted)", fontFamily: "Nunito, sans-serif", boxShadow: activeTab === t ? "var(--shadow-primary)" : "none" }}>
                    {t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>

              <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
                {loadingRooms ? (
                  <div style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
                    <i className="fa-solid fa-spinner fa-spin" style={{ marginBottom: 8, display: "block", fontSize: 18 }} />
                    <div style={{ fontSize: 13 }}>Loading...</div>
                  </div>
                ) : filteredRooms.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
                    <i className="fa-solid fa-comment-slash" style={{ fontSize: 24, marginBottom: 8, display: "block" }} />
                    <div style={{ fontSize: 13 }}>No conversations</div>
                  </div>
                ) : filteredRooms.map((room) => {
                  const other = getOtherUser(room);
                  const roomId = room._id || room.id;
                  const isSelected = (selectedRoom?._id || selectedRoom?.id)?.toString() === roomId?.toString();
                  const rc = roleColor(other?.role);
                  const hasUnread = unreadRoomIds.has(roomId?.toString());

                  return (
                    <div key={roomId}
                      onClick={() => selectRoom(room)}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px", borderRadius: 10, marginBottom: 4, cursor: "pointer", transition: "background 0.15s, border 0.15s", background: isSelected ? "var(--primary-light)" : hasUnread ? "rgba(239,68,68,0.04)" : "transparent", border: isSelected ? "1px solid rgba(79,126,255,0.2)" : hasUnread ? "1px solid rgba(239,68,68,0.15)" : "1px solid transparent" }}
                      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = "var(--surface-2)"; }}
                      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = hasUnread ? "rgba(239,68,68,0.04)" : "transparent"; }}>

                      <div style={{ position: "relative", flexShrink: 0 }}>
                        <img src={getImageUrl(other?.profileImage)} alt="profile" style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)" }} />
                        <div style={{ position: "absolute", bottom: 0, right: 0, width: 10, height: 10, borderRadius: "50%", background: "var(--emerald)", border: "2px solid var(--surface)" }} />
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", fontFamily: "Outfit, sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {other?.name || other?.username || "User"}
                          </span>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0, marginLeft: 6 }}>
                            {room.updatedAt && (
                              <span style={{ fontSize: 10, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                                {new Date(room.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            )}
                            {hasUnread && (
                              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", flexShrink: 0, boxShadow: "0 0 0 2px rgba(239,68,68,0.2)", animation: "pulseDot 1.5s ease-in-out infinite", display: "inline-block" }} />
                            )}
                          </div>
                        </div>
                        {other?.role && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 8px", borderRadius: 20, background: rc.bg, color: rc.color, textTransform: "capitalize", display: "inline-block", marginBottom: 2 }}>
                            {other.role}
                          </span>
                        )}
                        <div style={{ fontSize: 12, color: hasUnread ? "var(--text-primary)" : "var(--text-muted)", fontWeight: hasUnread ? 600 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {room.lastMessage || "Start conversation"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Right Panel ── */}
            <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {selectedRoom ? (
                <>
                  <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12, background: "linear-gradient(135deg, var(--primary-light), var(--surface))" }}>
                    <div style={{ position: "relative" }}>
                      <img src={getImageUrl(otherUser?.profileImage)} alt="profile" style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--primary-light)" }} />
                      <div style={{ position: "absolute", bottom: 1, right: 1, width: 10, height: 10, borderRadius: "50%", background: "var(--emerald)", border: "2px solid white" }} />
                    </div>
                    <div>
                      <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 15, color: "var(--text-primary)" }}>
                        {otherUser?.name || otherUser?.username || "User"}
                      </div>
                      {otherUser?.role && (
                        <div style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, background: roleColor(otherUser.role).bg, color: roleColor(otherUser.role).color, display: "inline-block", textTransform: "capitalize", marginTop: 2 }}>
                          {otherUser.role}
                        </div>
                      )}
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)", fontSize: 14 }}>
                        <i className="fa-solid fa-ellipsis" />
                      </div>
                    </div>
                  </div>

                  <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: 2 }}>
                    {loadingMessages ? (
                      <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 20, marginBottom: 8, display: "block" }} />
                        <div style={{ fontSize: 13 }}>Loading messages...</div>
                      </div>
                    ) : messages.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                        <i className="fa-solid fa-comments" style={{ fontSize: 32, marginBottom: 12, display: "block", opacity: 0.3 }} />
                        <div style={{ fontSize: 14 }}>No messages yet. Say hello!</div>
                      </div>
                    ) : renderMessages()}
                    <div ref={messagesEndRef} />
                  </div>

                  <div style={{ padding: "14px 16px", borderTop: "1px solid var(--border)", background: "var(--surface-2)", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ flex: 1, display: "flex", alignItems: "center", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 24, padding: "8px 16px", gap: 8, transition: "var(--transition)" }}>
                      <input type="text" placeholder="Type a message..." value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }}
                        style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontSize: 14, color: "var(--text-primary)", fontFamily: "Nunito, sans-serif" }} />
                    </div>
                    <button onClick={sendMessage}
                      style={{ width: 42, height: 42, borderRadius: "50%", background: "var(--primary)", color: "#fff", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-primary)", transition: "var(--transition)", fontSize: 15 }}
                      onMouseEnter={(e) => e.currentTarget.style.background = "var(--primary-dark)"}
                      onMouseLeave={(e) => e.currentTarget.style.background = "var(--primary)"}>
                      <i className="fa-solid fa-paper-plane" />
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--text-muted)", gap: 12 }}>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 4 }}>
                    <i className="fa-solid fa-comment-dots" style={{ fontSize: 30, color: "var(--primary)" }} />
                  </div>
                  <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 700, fontSize: 17, color: "var(--text-primary)" }}>Select a conversation</div>
                  <div style={{ fontSize: 13 }}>Choose a chat from the left to start messaging</div>
                  <button onClick={() => setShowNewChatModal(true)} style={{ marginTop: 8, padding: "10px 24px", borderRadius: 24, background: "var(--primary)", color: "#fff", border: "none", fontWeight: 700, cursor: "pointer", fontSize: 13, boxShadow: "var(--shadow-primary)", fontFamily: "Nunito, sans-serif" }}>
                    <i className="fa-solid fa-plus" style={{ marginRight: 8 }} />New Conversation
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowNewChatModal(false); }}>
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2><i className="fa-solid fa-comment-plus" style={{ marginRight: 10, color: "var(--primary)" }} />Start New Chat</h2>
              <button className="close-x" onClick={() => setShowNewChatModal(false)}>×</button>
            </div>
            <div className="modal-body" style={{ padding: "16px 20px" }}>
              {chatUsers.filter((u) => u.id !== currentUserId).length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
                  <div style={{ fontSize: 13 }}>No users available</div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {chatUsers.filter((u) => u.id !== currentUserId).map((user) => {
                    const rc = roleColor(user.role);
                    return (
                      <div key={user.id} onClick={() => { startChat(user.id, user.userModel || "User"); setShowNewChatModal(false); }}
                        style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, cursor: "pointer", border: "1px solid var(--border)", background: "var(--surface)", transition: "var(--transition)" }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-light)"; e.currentTarget.style.borderColor = "rgba(79,126,255,0.25)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "var(--surface)"; e.currentTarget.style.borderColor = "var(--border)"; }}>
                        <img src={getImageUrl(user.profileImage)} alt="profile" style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border)", flexShrink: 0 }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)", fontFamily: "Outfit, sans-serif" }}>{user.name}</div>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, background: rc.bg, color: rc.color, textTransform: "capitalize" }}>{user.role}</span>
                        </div>
                        <i className="fa-solid fa-chevron-right" style={{ color: "var(--text-muted)", fontSize: 12 }} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bottombar">
        {navItems.map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => navigate(item.path)}>
            <div><i className={`fa-solid ${item.icon}`} /></div>
            <div>{item.label}</div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes pulseDot {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%       { transform: scale(1.4); opacity: 0.7; }
        }
      `}</style>
    </div>
  );
};

export default AdminUserChat;
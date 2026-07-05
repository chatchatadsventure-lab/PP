import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "./NotificationContext";

const API_URL = "https://se-project-oldiecare.onrender.com";

const NotificationBell = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead, clearAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleOpen = () => {
    setOpen((prev) => !prev);
    // Mark all as "seen" (read) when opening
    if (!open) markAllRead();
  };

  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http")) return path;
    return `${API_URL}/${path}`;
  };

  const roleColor = (role) => {
    if (role === "nurse")    return { color: "#10b981", bg: "#d1fae5" };
    if (role === "relative") return { color: "#f59e0b", bg: "#fef3c7" };
    return { color: "#4f7eff", bg: "#ebf0ff" };
  };

  const timeAgo = (iso) => {
    if (!iso) return "";
    const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  };

  const handleNotifClick = (notif) => {
    markRead(notif.id);
    setOpen(false);
    navigate("/chat");
  };

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      {/* Bell Button */}
      <div
        className="noti-box"
        onClick={handleOpen}
        style={{ position: "relative", cursor: "pointer" }}
      >
        <i className="fa-solid fa-bell" />
        {unreadCount > 0 && (
          <span style={{
            position: "absolute",
            top: -4,
            right: -4,
            background: "#ef4444",
            color: "#fff",
            borderRadius: "50%",
            width: 18,
            height: 18,
            fontSize: 10,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "2px solid var(--surface, #fff)",
            fontFamily: "Outfit, sans-serif",
            lineHeight: 1,
            animation: "notifPop 0.3s ease",
          }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div style={{
          position: "absolute",
          top: "calc(100% + 10px)",
          right: 0,
          width: 340,
          background: "var(--surface, #fff)",
          border: "1px solid var(--border, #e2e8f0)",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          zIndex: 9999,
          overflow: "hidden",
          animation: "dropdownSlide 0.2s ease",
        }}>
          <style>{`
            @keyframes notifPop {
              0%   { transform: scale(0); }
              70%  { transform: scale(1.2); }
              100% { transform: scale(1); }
            }
            @keyframes dropdownSlide {
              from { opacity: 0; transform: translateY(-8px); }
              to   { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {/* Header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px 12px",
            borderBottom: "1px solid var(--border, #e2e8f0)",
            background: "linear-gradient(135deg, var(--primary-light, #ebf0ff), var(--surface, #fff))",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <i className="fa-solid fa-bell" style={{ color: "var(--primary, #4f7eff)", fontSize: 14 }} />
              <span style={{
                fontFamily: "Outfit, sans-serif",
                fontWeight: 800,
                fontSize: 15,
                color: "var(--text-primary, #1e293b)",
              }}>
                Notifications
              </span>
              {notifications.length > 0 && (
                <span style={{
                  background: "var(--primary, #4f7eff)",
                  color: "#fff",
                  borderRadius: 20,
                  padding: "1px 8px",
                  fontSize: 11,
                  fontWeight: 700,
                }}>
                  {notifications.length}
                </span>
              )}
            </div>
            {notifications.length > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); clearAll(); }}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: 11,
                  color: "var(--text-muted, #94a3b8)",
                  fontFamily: "Nunito, sans-serif",
                  fontWeight: 600,
                  padding: "2px 6px",
                  borderRadius: 6,
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => { e.target.style.color = "#ef4444"; }}
                onMouseLeave={(e) => { e.target.style.color = "var(--text-muted, #94a3b8)"; }}
              >
                Clear all
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {notifications.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "var(--text-muted, #94a3b8)",
              }}>
                <i className="fa-solid fa-bell-slash" style={{ fontSize: 28, marginBottom: 10, display: "block", opacity: 0.3 }} />
                <div style={{ fontSize: 13, fontFamily: "Nunito, sans-serif" }}>No new messages</div>
              </div>
            ) : notifications.map((notif) => {
              const rc = roleColor(notif.senderRole);
              const imgUrl = getImageUrl(notif.senderImage);
              const initials = notif.senderName
                ? notif.senderName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
                : "?";

              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotifClick(notif)}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 11,
                    padding: "12px 16px",
                    cursor: "pointer",
                    background: notif.read ? "transparent" : "rgba(79,126,255,0.05)",
                    borderBottom: "1px solid var(--border, #e2e8f0)",
                    transition: "background 0.15s",
                    position: "relative",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-light, #ebf0ff)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = notif.read ? "transparent" : "rgba(79,126,255,0.05)"; }}
                >
                  {/* Unread dot */}
                  {!notif.read && (
                    <div style={{
                      position: "absolute",
                      top: 16,
                      right: 12,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#4f7eff",
                    }} />
                  )}

                  {/* Avatar */}
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    {imgUrl ? (
                      <img src={imgUrl} alt={notif.senderName}
                        style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--border, #e2e8f0)" }} />
                    ) : (
                      <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #4f7eff, #8b5cf6)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: 14,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}>
                        {initials}
                      </div>
                    )}
                    {/* Role badge */}
                    <div style={{
                      position: "absolute",
                      bottom: -2,
                      right: -2,
                      width: 16,
                      height: 16,
                      borderRadius: "50%",
                      background: rc.bg,
                      border: "2px solid var(--surface, #fff)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}>
                      <i className={`fa-solid ${notif.senderRole === "nurse" ? "fa-user-nurse" : notif.senderRole === "relative" ? "fa-heart" : "fa-user"}`}
                        style={{ fontSize: 7, color: rc.color }} />
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
                      <span style={{
                        fontFamily: "Outfit, sans-serif",
                        fontWeight: 700,
                        fontSize: 13,
                        color: "var(--text-primary, #1e293b)",
                      }}>
                        {notif.senderName}
                      </span>
                      <span style={{ fontSize: 10, color: "var(--text-muted, #94a3b8)", fontFamily: "Nunito, sans-serif" }}>
                        {timeAgo(notif.timestamp)}
                      </span>
                    </div>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "1px 7px",
                      borderRadius: 20,
                      background: rc.bg,
                      color: rc.color,
                      textTransform: "capitalize",
                      display: "inline-block",
                      marginBottom: 4,
                    }}>
                      {notif.senderRole || "user"}
                    </span>
                    <div style={{
                      fontSize: 12,
                      color: "var(--text-secondary, #475569)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      fontFamily: "Nunito, sans-serif",
                    }}>
                      {notif.message}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding: "10px 16px",
              borderTop: "1px solid var(--border, #e2e8f0)",
              textAlign: "center",
              background: "var(--surface-2, #f8fafc)",
            }}>
              <button
                onClick={() => { setOpen(false); navigate("/chat"); }}
                style={{
                  background: "var(--primary, #4f7eff)",
                  color: "#fff",
                  border: "none",
                  padding: "8px 20px",
                  borderRadius: 20,
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: "Nunito, sans-serif",
                  width: "100%",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => { e.target.style.background = "var(--primary-dark, #3b63ff)"; }}
                onMouseLeave={(e) => { e.target.style.background = "var(--primary, #4f7eff)"; }}
              >
                <i className="fa-solid fa-comment-dots" style={{ marginRight: 6 }} />
                View All Messages
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
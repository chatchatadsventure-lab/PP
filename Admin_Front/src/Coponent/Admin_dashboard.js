import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";

const API_URL = "https://se-project-oldiecare.onrender.com";

// ─── Popup Modal ──────────────────────────────────────────────────────────────
const Modal = ({ onClose, children }) => (
  <div
    onClick={onClose}
    style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(15,23,42,0.55)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        background: "var(--surface-1, #fff)", borderRadius: 16,
        boxShadow: "0 24px 64px rgba(0,0,0,0.18)", width: "100%", maxWidth: 480,
        maxHeight: "85vh", overflowY: "auto", padding: "28px 28px 24px",
        position: "relative",
      }}
    >
      <button
        onClick={onClose}
        style={{
          position: "absolute", top: 16, right: 16,
          background: "var(--surface-2, #f1f5f9)", border: "none",
          borderRadius: 8, width: 32, height: 32, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "var(--text-muted, #94a3b8)", fontSize: 16,
        }}
      ><i className="fa-solid fa-xmark" /></button>
      {children}
    </div>
  </div>
);

// ─── CareReport Popup ─────────────────────────────────────────────────────────
const CareReportPopup = ({ report, onClose }) => {
  const nurseName =
    report.nurse?.userId?.name || report.nurse?.name || "Unknown Nurse";
  const nurseImg = report.nurse?.userId?.profileImage || null;
  const dateObj = report.date ? new Date(report.date) : null;
  const dateStr = dateObj
    ? dateObj.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "-";
  const timeStr = dateObj
    ? dateObj.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : "-";

  const moodColor = {
    good: "#10b981", Great: "#4f7eff", Bad: "#f43f5e",
    Fair: "#f59e0b", Neutral: "#94a3b8",
  };
  const mood = report.mood || "-";
  const moodC = moodColor[mood] || "#94a3b8";

  return (
    <Modal onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 10,
          background: "linear-gradient(135deg,#4f7eff22,#8b5cf622)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i className="fa-solid fa-file-medical" style={{ color: "#4f7eff", fontSize: 18 }} />
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: "var(--text-primary,#1e293b)", fontFamily: "Outfit,sans-serif" }}>
            Care Report
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted,#94a3b8)", marginTop: 2 }}>
            {dateStr} · {timeStr}
          </div>
        </div>
      </div>

      {/* Nurse */}
      <div style={{
        background: "var(--surface-2,#f8fafc)", borderRadius: 12,
        padding: "14px 16px", marginBottom: 12,
        display: "flex", alignItems: "center", gap: 12,
        border: "1px solid var(--border,#e2e8f0)",
      }}>
        {nurseImg ? (
          <img src={nurseImg} alt={nurseName} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <div style={{
            width: 38, height: 38, borderRadius: "50%",
            background: "linear-gradient(135deg,#4f7eff,#8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 700, fontSize: 14,
          }}>{nurseName.charAt(0).toUpperCase()}</div>
        )}
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>Caregiver</div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary,#1e293b)" }}>{nurseName}</div>
        </div>
      </div>

      {/* Mood + Meal Status */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
        <div style={{ background: "var(--surface-2,#f8fafc)", borderRadius: 10, padding: "12px 14px", border: "1px solid var(--border,#e2e8f0)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Mood</div>
          <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 13, fontWeight: 700, background: moodC + "22", color: moodC }}>{mood}</span>
        </div>
        {report.mealStatus && (
          <div style={{ background: "var(--surface-2,#f8fafc)", borderRadius: 10, padding: "12px 14px", border: "1px solid var(--border,#e2e8f0)" }}>
            <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Meal Status</div>
            <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary,#1e293b)" }}>{report.mealStatus}</span>
          </div>
        )}
      </div>

      {/* Note */}
      {report.note && (
        <div style={{ background: "var(--surface-2,#f8fafc)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border,#e2e8f0)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Note</div>
          <div style={{ fontSize: 14, color: "var(--text-primary,#1e293b)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{report.note}</div>
        </div>
      )}
    </Modal>
  );
};

// ─── Evaluation Popup ─────────────────────────────────────────────────────────
const EvaluationPopup = ({ evaluation, onClose }) => {
  const relativeName =
    evaluation.relative?.name || "Unknown Relative";
  const relativeImg = evaluation.relative?.profileImage || null;
  const dateObj = evaluation.date ? new Date(evaluation.date) : null;
  const dateStr = dateObj
    ? dateObj.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "-";
  const timeStr = dateObj
    ? dateObj.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : "-";

  const stars = Array.from({ length: 5 }, (_, i) => i < (evaluation.rating || 0));

  return (
    <Modal onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 10,
          background: "linear-gradient(135deg,#f59e0b22,#f43f5e22)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i className="fa-solid fa-star" style={{ color: "#f59e0b", fontSize: 18 }} />
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: "var(--text-primary,#1e293b)", fontFamily: "Outfit,sans-serif" }}>
            Nurse Evaluation
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted,#94a3b8)", marginTop: 2 }}>
            {dateStr} · {timeStr}
          </div>
        </div>
      </div>

      {/* Relative */}
      <div style={{
        background: "var(--surface-2,#f8fafc)", borderRadius: 12,
        padding: "14px 16px", marginBottom: 12,
        display: "flex", alignItems: "center", gap: 12,
        border: "1px solid var(--border,#e2e8f0)",
      }}>
        {relativeImg ? (
          <img src={relativeImg} alt={relativeName} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <div style={{
            width: 38, height: 38, borderRadius: "50%",
            background: "linear-gradient(135deg,#f59e0b,#f43f5e)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", fontWeight: 700, fontSize: 14,
          }}>{relativeName.charAt(0).toUpperCase()}</div>
        )}
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>Reviewed by</div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary,#1e293b)" }}>{relativeName}</div>
        </div>
      </div>

      {/* Rating */}
      <div style={{
        background: "var(--surface-2,#f8fafc)", borderRadius: 12,
        padding: "14px 16px", marginBottom: 12,
        border: "1px solid var(--border,#e2e8f0)",
        display: "flex", alignItems: "center", gap: 16,
      }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 6 }}>Rating</div>
          <div style={{ display: "flex", gap: 4 }}>
            {stars.map((filled, i) => (
              <i key={i} className={`fa-${filled ? "solid" : "regular"} fa-star`}
                style={{ color: filled ? "#f59e0b" : "#cbd5e1", fontSize: 20 }} />
            ))}
          </div>
        </div>
        <div style={{
          marginLeft: "auto", fontSize: 36, fontWeight: 900,
          color: "#f59e0b", fontFamily: "Outfit,sans-serif", lineHeight: 1,
        }}>
          {evaluation.rating || 0}<span style={{ fontSize: 16, color: "var(--text-muted,#94a3b8)", fontWeight: 500 }}>/5</span>
        </div>
      </div>

      {/* Comment */}
      {evaluation.comment && (
        <div style={{ background: "var(--surface-2,#f8fafc)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border,#e2e8f0)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 8 }}>Comment</div>
          <div style={{ fontSize: 14, color: "var(--text-primary,#1e293b)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{evaluation.comment}</div>
        </div>
      )}

      {/* Dimensions */}
      {evaluation.dimensions && Object.keys(evaluation.dimensions).length > 0 && (
        <div style={{ marginTop: 12, background: "var(--surface-2,#f8fafc)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border,#e2e8f0)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted,#94a3b8)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 10 }}>Dimensions</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(evaluation.dimensions).map(([key, val]) => (
              <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, color: "var(--text-primary,#1e293b)", textTransform: "capitalize" }}>{key.replace(/_/g, " ")}</span>
                <div style={{ display: "flex", gap: 3 }}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <i key={i} className={`fa-${i < val ? "solid" : "regular"} fa-star`}
                      style={{ color: i < val ? "#f59e0b" : "#cbd5e1", fontSize: 13 }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
};

// ─── Loading spinner for report list ─────────────────────────────────────────
const Spinner = () => (
  <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
    <div style={{
      width: 28, height: 28, borderRadius: "50%",
      border: "3px solid var(--border,#e2e8f0)",
      borderTopColor: "var(--primary,#4f7eff)",
      animation: "spin 0.7s linear infinite",
    }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Dashboard = () => {
  const navigate = useNavigate();
  const [adminData, setAdminData] = useState(null);
  const [stats, setStats] = useState({ totalElderly: 0, caregivers: 0, activeTasks: 0, sosAlerts: 0 });
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");

  // Reports state
  const [reports, setReports] = useState([]);
  const [reportSearch, setReportSearch] = useState("");
  const [reportsLoading, setReportsLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedUserRole, setSelectedUserRole] = useState(null);
  const [selectedUserName, setSelectedUserName] = useState("");

  // Popup state
  const [popupCareReport, setPopupCareReport] = useState(null);
  const [popupEvaluation, setPopupEvaluation] = useState(null);

  const getToken = () => localStorage.getItem("token");
  const authHeaders = () => ({ Authorization: `Bearer ${getToken()}` });

  const fetchAdmin = async () => {
    try {
      const token = getToken();
      if (!token) return;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, { headers: authHeaders() });
      const data = await res.json();
      if (res.ok) setAdminData(data);
    } catch (err) { console.error(err); }
  };

  const fetchStats = async () => {
    try {
      const [elderlyRes, nursesRes, tasksRes, sosRes] = await Promise.all([
        fetch(`${API_URL}/api/users/elderly-card`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/users/nurses`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/activity/all`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/sos/active`, { headers: authHeaders() }),
      ]);
      const [elderlyData, nursesData, tasksData, sosData] = await Promise.all([
        elderlyRes.ok ? elderlyRes.json() : [],
        nursesRes.ok ? nursesRes.json() : [],
        tasksRes.ok ? tasksRes.json() : [],
        sosRes.ok ? sosRes.json() : [],
      ]);
      const activeTasks = Array.isArray(tasksData)
        ? tasksData.filter((t) => t.status?.toLowerCase() !== "completed").length : 0;
      setStats({
        totalElderly: Array.isArray(elderlyData) ? elderlyData.length : 0,
        caregivers: Array.isArray(nursesData) ? nursesData.length : 0,
        activeTasks,
        sosAlerts: Array.isArray(sosData) ? sosData.length : 0,
      });
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const fetchUsers = async () => {
    try {
      const [elderlyRes, nursesRes, relativesRes] = await Promise.all([
        fetch(`${API_URL}/api/users/elderly-card`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/users/nurses`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/users/relatives`, { headers: authHeaders() }),
      ]);
      const [elderlyData, nursesData, relativesData] = await Promise.all([
        elderlyRes.ok ? elderlyRes.json() : [],
        nursesRes.ok ? nursesRes.json() : [],
        relativesRes.ok ? relativesRes.json() : [],
      ]);
      const elderly = Array.isArray(elderlyData)
        ? elderlyData.map((u) => ({ id: u.id || u._id, name: u.name || "Unknown", role: "elderly", image: u.image || u.profileImage || null, sub: `Room: ${u.room || "-"}` })) : [];
      const nurses = Array.isArray(nursesData)
        ? nursesData.map((u) => ({ id: u._id, name: u.userId?.name || "Unknown", role: "nurse", image: u.userId?.profileImage || null, sub: u.specialization || "Nurse" })) : [];
      const relatives = Array.isArray(relativesData)
        ? relativesData.map((u) => ({ id: u._id, name: u.userId?.name || "Unknown", role: "relative", image: u.userId?.profileImage || null, sub: u.relationship || "Relative" })) : [];
      setUsers([...elderly, ...nurses, ...relatives]);
    } catch (err) { console.error(err); }
  };

  const fetchReportsForUser = async (userId, role) => {
    setReports([]);
    setReportsLoading(true);
    try {
      if (role === "elderly") {
        const res = await fetch(`${API_URL}/api/care-reports/${userId}`, { headers: authHeaders() });
        const data = res.ok ? await res.json() : [];
        setReports(Array.isArray(data) ? data.map(r => ({ ...r, _reportType: "care" })) : []);
      } else if (role === "nurse") {
        const elderlyRes = await fetch(`${API_URL}/api/elderlies/assigned/${userId}`, { headers: authHeaders() });
        const elderlyList = elderlyRes.ok ? await elderlyRes.json() : [];
        if (Array.isArray(elderlyList) && elderlyList.length > 0) {
          const evalPromises = elderlyList.map(e =>
            fetch(`${API_URL}/api/evaluations/${e._id || e.id}`, { headers: authHeaders() })
              .then(r => r.ok ? r.json() : { evaluations: [] })
          );
          const results = await Promise.all(evalPromises);
          const allEvals = results.flatMap(r => Array.isArray(r.evaluations) ? r.evaluations : []);
          allEvals.sort((a, b) => new Date(b.date) - new Date(a.date));
          setReports(allEvals.map(e => ({ ...e, _reportType: "evaluation" })));
        } else {
          setReports([]);
        }
      } else {
        setReports([]);
      }
    } catch (err) {
      console.error(err);
      setReports([]);
    } finally {
      setReportsLoading(false);
    }
  };

  const fetchDefaultReports = async () => {
    try {
      const elderlyRes = await fetch(`${API_URL}/api/users/elderly-card`, { headers: authHeaders() });
      if (!elderlyRes.ok) return;
      const elderlyData = await elderlyRes.json();
      if (!Array.isArray(elderlyData) || elderlyData.length === 0) return;
      const top5 = elderlyData.slice(0, 5);
      const reportPromises = top5.map((e) =>
        fetch(`${API_URL}/api/care-reports/${e.id || e._id}`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : []))
      );
      const results = await Promise.all(reportPromises);
      const allReports = results.flat()
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 20)
        .map(r => ({ ...r, _reportType: "care" }));
      setReports(allReports);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchAdmin(); fetchStats(); fetchUsers(); fetchDefaultReports();
  }, []);

  const handleUserClick = (user) => {
    if (user.role === "relative") return;
    if (selectedUserId === user.id && selectedUserRole === user.role) {
      setSelectedUserId(null);
      setSelectedUserRole(null);
      setSelectedUserName("");
      fetchDefaultReports();
      return;
    }
    setSelectedUserId(user.id);
    setSelectedUserRole(user.role);
    setSelectedUserName(user.name);
    fetchReportsForUser(user.id, user.role);
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchSearch = u.name.toLowerCase().includes(userSearch.toLowerCase());
    return matchRole && matchSearch;
  });

  const filteredReports = reports.filter((r) => {
    if (r._reportType === "care") {
      const title = r.title || r.summary || r.note || "Care Report";
      return title.toLowerCase().includes(reportSearch.toLowerCase());
    } else {
      const name = r.relative?.name || "Evaluation";
      return name.toLowerCase().includes(reportSearch.toLowerCase());
    }
  });

  const roleBadge = {
    elderly: { label: "Elderly", color: "#4f7eff", bg: "#ebf0ff" },
    nurse:   { label: "Nurse",   color: "#10b981", bg: "#d1fae5" },
    relative:{ label: "Relative",color: "#f59e0b", bg: "#fef3c7" },
  };

  const Avatar = ({ name, image, size = 38 }) => {
    const initials = name ? name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "?";
    return image ? (
      <img src={image} alt={name}
        style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: "2px solid #e2e8f0" }}
        onError={(e) => { e.target.style.display = "none"; }} />
    ) : (
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: "linear-gradient(135deg, #4f7eff, #8b5cf6)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontSize: size * 0.35, fontWeight: 700, flexShrink: 0,
      }}>{initials}</div>
    );
  };

  const statCards = [
    { icon: "fa-user-group", colorClass: "blue", label: "Total Elderly", value: stats.totalElderly, status: "Active", statusColor: "#10b981" },
    { icon: "fa-heart-pulse", colorClass: "purple", label: "Caregivers", value: stats.caregivers, status: "On Duty", statusColor: "#10b981" },
    { icon: "fa-list-check", colorClass: "yellow", label: "Active Tasks", value: stats.activeTasks, status: stats.activeTasks > 100 ? "High" : "Moderate", statusColor: stats.activeTasks > 100 ? "#f43f5e" : "#f59e0b" },
    { icon: "fa-bell", colorClass: "red", label: "SOS Alerts", value: stats.sosAlerts, status: stats.sosAlerts > 0 ? "Critical" : "All Clear", statusColor: stats.sosAlerts > 0 ? "#f43f5e" : "#10b981" },
  ];

  const reportPanelTitle = selectedUserId
    ? selectedUserRole === "elderly"
      ? `Care Reports · ${selectedUserName}`
      : `Evaluations · ${selectedUserName}`
    : "Reports Overview";

  const reportPanelIcon = selectedUserRole === "nurse"
    ? "fa-solid fa-star"
    : "fa-solid fa-chart-bar";

  return (
    <div className="dashboard-container">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      {popupCareReport && (
        <CareReportPopup report={popupCareReport} onClose={() => setPopupCareReport(null)} />
      )}
      {popupEvaluation && (
        <EvaluationPopup evaluation={popupEvaluation} onClose={() => setPopupEvaluation(null)} />
      )}

      {/* Top Bar */}
      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box">
            <img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} />
          </div>
          <div>Admin Dashboard</div>
        </div>
        <div className="topbar-right">
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info">
            <div className="name">{adminData?.username || "Loading..."}</div>
            <div className="role">Administrator</div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="container">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="menu-item active"><span className="menu-icon"><i className="fa-solid fa-chart-line"></i></span>Dashboard</div>
          <div className="menu-item" onClick={() => navigate("/User")} style={{ cursor: "pointer" }}><span className="menu-icon"><i className="fa-solid fa-people-group"></i></span>Users</div>
          <div className="menu-item" onClick={() => navigate("/Report")} style={{ cursor: "pointer" }}><span className="menu-icon"><i className="fa-solid fa-chart-bar"></i></span>Reports</div>
          <div className="menu-item" onClick={() => navigate("/Task")} style={{ cursor: "pointer" }}><span className="menu-icon"><i className="fa-solid fa-tasks"></i></span>Tasks</div>
          <div className="menu-item" onClick={() => navigate("/Setting")} style={{ cursor: "pointer" }}><span className="menu-icon"><i className="fa-solid fa-cog"></i></span>Setting</div>
        </div>

        {/* Main Content */}
        <div className="content">
          {/* Stat Cards */}
          <div className="cards">
            {statCards.map((card, i) => (
              <div className="card" key={i}>
                <div className="card-header">
                  <div className={`icon-box ${card.colorClass}`}><i className={`fa-solid ${card.icon}`}></i></div>
                  <div className="status" style={{ color: card.statusColor }}>{card.status}</div>
                </div>
                <div className="title">{card.label}</div>
                <div className="number">{loading ? <span style={{ fontSize: 20, color: "#b0bcc9" }}>—</span> : card.value}</div>
              </div>
            ))}
          </div>

          {/* Big Cards */}
          <div className="two-cards">
            {/* ── User Management ── */}
            <div className="big-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="big-card-header">
                <div className="big-card-title">User Management</div>
                <i className="fa-solid fa-people-group"></i>
              </div>

              {!selectedUserId && (
                <div style={{ padding: "6px 18px 0", fontSize: 11, color: "var(--text-muted)", fontStyle: "italic" }}>
                  Click an Elderly or Nurse to view their reports →
                </div>
              )}
              {selectedUserId && (
                <div style={{ padding: "6px 18px 0", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 11, color: "var(--primary,#4f7eff)", fontWeight: 700 }}>
                    <i className="fa-solid fa-link" style={{ marginRight: 4 }} />
                    Showing reports for {selectedUserName}
                  </span>
                  <button onClick={() => { setSelectedUserId(null); setSelectedUserRole(null); setSelectedUserName(""); fetchDefaultReports(); }}
                    style={{ marginLeft: "auto", fontSize: 11, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6, padding: "2px 8px", cursor: "pointer", color: "var(--text-muted)" }}>
                    Clear
                  </button>
                </div>
              )}

              <div style={{ padding: "10px 18px 8px" }}>
                <div style={{ display: "flex", alignItems: "center", background: "var(--surface-2)", borderRadius: 8, padding: "7px 12px", gap: 8, border: "1px solid var(--border)" }}>
                  <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--text-muted)", fontSize: 12 }}></i>
                  <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search users..."
                    style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, width: "100%", color: "var(--text-primary)", fontFamily: "Nunito, sans-serif" }} />
                </div>
              </div>

              <div style={{ display: "flex", gap: 6, padding: "0 18px 10px", flexWrap: "wrap" }}>
                {["all", "elderly", "nurse", "relative"].map((r) => (
                  <button key={r} onClick={() => setRoleFilter(r)} style={{
                    padding: "4px 12px", borderRadius: 20, border: "none", cursor: "pointer",
                    fontSize: 12, fontWeight: 700, transition: "all 0.15s",
                    background: roleFilter === r ? "var(--primary)" : "var(--surface-2)",
                    color: roleFilter === r ? "#fff" : "var(--text-muted)",
                    fontFamily: "Nunito, sans-serif",
                    boxShadow: roleFilter === r ? "var(--shadow-primary)" : "none",
                  }}>
                    {r === "all" ? "All" : roleBadge[r]?.label}
                    <span style={{ marginLeft: 5, background: roleFilter === r ? "rgba(255,255,255,0.25)" : "var(--border)", borderRadius: 10, padding: "1px 6px", fontSize: 11 }}>
                      {r === "all" ? users.length : users.filter((u) => u.role === r).length}
                    </span>
                  </button>
                ))}
              </div>

              <div style={{ flex: 1, overflowY: "auto", maxHeight: 280, padding: "0 18px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
                {filteredUsers.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0", fontSize: 13 }}>No users found</div>
                ) : filteredUsers.map((u) => {
                  const isClickable = u.role === "elderly" || u.role === "nurse";
                  const isSelected = selectedUserId === u.id && selectedUserRole === u.role;
                  return (
                    <div key={u.id}
                      onClick={() => isClickable && handleUserClick(u)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "9px 12px",
                        borderRadius: 10,
                        background: isSelected ? "var(--primary-light, #ebf0ff)" : "var(--surface-2)",
                        border: isSelected ? "1.5px solid var(--primary,#4f7eff)" : "1px solid var(--border)",
                        cursor: isClickable ? "pointer" : "default",
                        transition: "background 0.15s, border 0.15s",
                        position: "relative",
                      }}
                      onMouseEnter={(e) => { if (isClickable) e.currentTarget.style.background = "var(--primary-light, #ebf0ff)"; }}
                      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "var(--surface-2)"; }}
                    >
                      <Avatar name={u.name} image={u.image} size={36} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 1 }}>{u.sub}</div>
                      </div>
                      <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: roleBadge[u.role]?.bg, color: roleBadge[u.role]?.color, flexShrink: 0 }}>
                        {roleBadge[u.role]?.label}
                      </span>
                      {isClickable && (
                        <i className="fa-solid fa-chevron-right"
                          style={{ fontSize: 10, color: isSelected ? "var(--primary,#4f7eff)" : "var(--text-muted)", marginLeft: 2, flexShrink: 0 }} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Reports Overview ── */}
            <div className="big-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="big-card-header">
                <div className="big-card-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {reportPanelTitle}
                  {selectedUserId && (
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20,
                      background: selectedUserRole === "nurse" ? "#fef3c7" : "#ebf0ff",
                      color: selectedUserRole === "nurse" ? "#f59e0b" : "#4f7eff",
                    }}>
                      {selectedUserRole === "nurse" ? "Evaluations" : "Care Reports"}
                    </span>
                  )}
                </div>
                <i className={reportPanelIcon}></i>
              </div>

              <div style={{ padding: "12px 18px 10px" }}>
                <div style={{ display: "flex", alignItems: "center", background: "var(--surface-2)", borderRadius: 8, padding: "7px 12px", gap: 8, border: "1px solid var(--border)" }}>
                  <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--text-muted)", fontSize: 12 }}></i>
                  <input value={reportSearch} onChange={(e) => setReportSearch(e.target.value)} placeholder="Search reports..."
                    style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, width: "100%", color: "var(--text-primary)", fontFamily: "Nunito, sans-serif" }} />
                </div>
              </div>

              <div style={{ flex: 1, overflowY: "auto", maxHeight: 320, padding: "0 18px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
                {reportsLoading ? (
                  <Spinner />
                ) : reports.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0", fontSize: 13 }}>
                    {selectedUserId ? "No records found" : "No reports found"}
                  </div>
                ) : filteredReports.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0", fontSize: 13 }}>No results for "{reportSearch}"</div>
                ) : filteredReports.map((r, i) => {

                  // ── Care Report row ──
                  if (r._reportType === "care") {
                    const title = r.title || r.summary || r.note?.slice(0, 40) || "Care Report";
                    const dateStr = r.date ? new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";
                    const nurseName = r.nurse?.userId?.name || r.nurse?.name || "Unknown Nurse";
                    return (
                      <div key={r._id || i}
                        onClick={() => setPopupCareReport(r)}
                        style={{
                          padding: "10px 12px", borderRadius: 10, background: "var(--surface-2)",
                          border: "1px solid var(--border)",
                          display: "flex", alignItems: "center", gap: 12,
                          cursor: "pointer", transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "var(--primary-light,#ebf0ff)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface-2)"}
                      >
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: "var(--primary-light,#ebf0ff)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <i className="fa-solid fa-file-medical" style={{ color: "var(--primary,#4f7eff)", fontSize: 14 }}></i>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{dateStr} · {nurseName}</div>
                        </div>
                        <i className="fa-solid fa-chevron-right" style={{ fontSize: 10, color: "var(--text-muted)", flexShrink: 0 }} />
                      </div>
                    );
                  }

                  // ── Evaluation row ──
                  if (r._reportType === "evaluation") {
                    const relName = r.relative?.name || "Unknown Relative";
                    const dateStr = r.date ? new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";
                    const rating = r.rating || 0;
                    return (
                      <div key={r._id || i}
                        onClick={() => setPopupEvaluation(r)}
                        style={{
                          padding: "10px 12px", borderRadius: 10, background: "var(--surface-2)",
                          border: "1px solid var(--border)",
                          display: "flex", alignItems: "center", gap: 12,
                          cursor: "pointer", transition: "background 0.15s",
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "#fef9ec"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface-2)"}
                      >
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <i className="fa-solid fa-star" style={{ color: "#f59e0b", fontSize: 14 }}></i>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{relName}</div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{dateStr}</div>
                        </div>
                        <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                          {Array.from({ length: 5 }, (_, idx) => (
                            <i key={idx} className={`fa-${idx < rating ? "solid" : "regular"} fa-star`}
                              style={{ color: idx < rating ? "#f59e0b" : "#cbd5e1", fontSize: 12 }} />
                          ))}
                        </div>
                        <i className="fa-solid fa-chevron-right" style={{ fontSize: 10, color: "var(--text-muted)", flexShrink: 0, marginLeft: 4 }} />
                      </div>
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bottombar">
        <div className="bottom-item active"><div><i className="fa-solid fa-chart-line"></i></div><div>Dashboard</div></div>
        <div className="bottom-item" onClick={() => navigate("/User")}><div><i className="fa-solid fa-people-group"></i></div><div>User</div></div>
        <div className="bottom-item" onClick={() => navigate("/Report")}><div><i className="fa-solid fa-chart-bar"></i></div><div>Report</div></div>
        <div className="bottom-item" onClick={() => navigate("/Task")}><div><i className="fa-solid fa-tasks"></i></div><div>Task</div></div>
        <div className="bottom-item" onClick={() => navigate("/Setting")}><div><i className="fa-solid fa-cog"></i></div><div>Setting</div></div>
      </div>
    </div>
  );
};

export default Dashboard;
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";

const API_URL = "https://se-project-oldiecare.onrender.com";

const AdminReportsEstimateDetail = () => {
  const { nurseId } = useParams();
  const navigate = useNavigate();

  const [adminData, setAdminData]     = useState(null);
  const [nurse, setNurse]             = useState(null);
  const [elderlyList, setElderlyList] = useState([]);
  const [avgRating, setAvgRating]     = useState(0);
  const [totalEvals, setTotalEvals]   = useState(0);
  const [careReports, setCareReports] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchText, setSearchText]   = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab]     = useState("care");
  const itemsPerPage = 5;

  // ── fetch admin ──
  useEffect(() => {
    const fetchAdmin = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const payload = JSON.parse(atob(token.split(".")[1]));
        const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok) setAdminData(data);
      } catch (err) { console.error(err); }
    };
    fetchAdmin();
  }, []);

  // ── fetch all nurse data ──
  const fetchAll = useCallback(async () => {
    if (!nurseId) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const nurseRes = await fetch(`${API_URL}/api/users/nurses/${nurseId}`, { headers });
      const nurseData = await nurseRes.json();
      if (nurseRes.ok) setNurse(nurseData);

      const elderlyRes = await fetch(`${API_URL}/api/elderlies/assigned/${nurseId}`, { headers });
      const elderlies = await elderlyRes.json();
      const list = Array.isArray(elderlies) ? elderlies : [];
      setElderlyList(list);

      const [evalResults, reportArrays] = await Promise.all([
        Promise.all(
          list.map(async (el) => {
            const r = await fetch(`${API_URL}/api/evaluations/${el._id}`, { headers });
            const d = await r.json();
            if (!r.ok) return { total: 0, avgRating: 0, evaluations: [] };
            const tagged = (d.evaluations || []).map((ev) => {
              console.log("relative raw:", ev.relative); // ← เพิ่มบรรทัดนี้
              return {
                ...ev,
                elderlyName: el.userId?.name || "ไม่ระบุ",
              };
            });
            return { total: d.total, avgRating: d.avgRating, evaluations: tagged };
          })
        ),
        Promise.all(
          list.map(async (el) => {
            const r = await fetch(`${API_URL}/api/care-reports/${el._id}`, { headers });
            const d = await r.json();
            if (!r.ok || !Array.isArray(d)) return [];
            return d.map((rep) => ({ ...rep, elderlyName: el.userId?.name || "ไม่ระบุ" }));
          })
        ),
      ]);

      const totalE   = evalResults.reduce((s, e) => s + e.total, 0);
      const weighted = evalResults.reduce((s, e) => s + e.avgRating * e.total, 0);
      setTotalEvals(totalE);
      setAvgRating(totalE > 0 ? parseFloat((weighted / totalE).toFixed(1)) : 0);

      const allEvals = evalResults
        .flatMap((e) => e.evaluations)
        .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
      setEvaluations(allEvals);

      const allReports = reportArrays
        .flat()
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      setCareReports(allReports);

    } catch (err) {
      console.error("fetchAll error:", err);
    } finally {
      setLoading(false);
    }
  }, [nurseId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => { setCurrentPage(1); }, [activeTab, searchText]);

  const activeData = activeTab === "care" ? careReports : evaluations;

  const filtered = activeData.filter((r) => {
    const name   = (r.elderlyName || "").toLowerCase();
    const detail = activeTab === "care"
      ? (r.detail || r.description || r.note || r.summary || "").toLowerCase()
      : (r.comment || r.feedback || r.note || "").toLowerCase();
    return name.includes(searchText.toLowerCase()) || detail.includes(searchText.toLowerCase());
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginated  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatDate = (d) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" });
  };

  const renderStars = (score) => {
    const full = Math.floor(score);
    const half = score - full >= 0.5;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
        {[...Array(5)].map((_, i) => (
          <i key={i}
            className={
              i < full ? "fa-solid fa-star"
              : i === full && half ? "fa-solid fa-star-half-stroke"
              : "fa-regular fa-star"
            }
            style={{ color: "var(--amber)", fontSize: 13 }}
          />
        ))}
        <span style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, marginLeft: 6, fontSize: 14, color: "var(--text-primary)" }}>{score}</span>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/5.0</span>
      </div>
    );
  };

  const renderStarsSmall = (score) => {
    const full = Math.floor(score);
    const half = score - full >= 0.5;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
        {[...Array(5)].map((_, i) => (
          <i key={i}
            className={
              i < full ? "fa-solid fa-star"
              : i === full && half ? "fa-solid fa-star-half-stroke"
              : "fa-regular fa-star"
            }
            style={{ color: "#f59e0b", fontSize: 11 }}
          />
        ))}
        <span style={{ fontWeight: 700, marginLeft: 4, fontSize: 12, color: "var(--text-primary)" }}>{score}</span>
      </div>
    );
  };

  // ── Mood Badge Helper ──
  const renderMoodBadge = (mood) => {
    if (!mood) return <span style={{ color: "var(--text-muted)", fontSize: 12 }}>-</span>;
    const config = {
      Good: { bg: "#dcfce7", color: "#16a34a", emoji: "😊", label: "ดี" },
      Bad:  { bg: "#fee2e2", color: "#dc2626", emoji: "😞", label: "แย่" },
    };
    const c = config[mood] || { bg: "#fef9c3", color: "#ca8a04", emoji: "😐", label: mood };
    return (
      <span style={{
        fontSize: 12, fontWeight: 700,
        padding: "3px 10px", borderRadius: 20,
        background: c.bg, color: c.color,
      }}>
        {c.emoji} {c.label}
      </span>
    );
  };

  const statItems = [
    { icon: "fa-users",        colorClass: "blue",   label: "ผู้สูงอายุในความดูแล", value: `${elderlyList.length} คน` },
    { icon: "fa-star",         colorClass: "yellow", label: "คะแนนเฉลี่ย",          value: avgRating > 0 ? renderStars(avgRating) : <span style={{ color: "var(--text-muted)", fontSize: 13 }}>ยังไม่มีคะแนน</span> },
    { icon: "fa-comment-dots", colorClass: "purple", label: "การประเมินทั้งหมด",    value: `${totalEvals} ครั้ง` },
    { icon: "fa-file-medical", colorClass: "green",  label: "บันทึกการดูแล",        value: `${careReports.length} รายการ` },
  ];

  const navItems = [
    { icon: "fa-chart-line",   label: "Dashboard", path: "/Dashboard" },
    { icon: "fa-people-group", label: "Users",     path: "/User" },
    { icon: "fa-chart-bar",    label: "Reports",   path: "/Report", active: true },
    { icon: "fa-tasks",        label: "Tasks",     path: "/Task" },
    { icon: "fa-cog",          label: "Setting",   path: "/Setting" },
  ];

  const tabs = [
    { key: "care", icon: "fa-file-medical", label: "บันทึกการดูแล", count: careReports.length },
    { key: "eval", icon: "fa-star",         label: "การประเมิน",     count: evaluations.length },
  ];

  return (
    <div className="admin-user-wrapper">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      {/* ── Top Bar ── */}
      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box">
            <img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} />
          </div>
          <div>Admin Reports</div>
        </div>
        <div className="topbar-right">
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info">
            <div className="name">{adminData?.username || "Loading..."}</div>
            <div className="role">Administrator</div>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="container">
        <div className="sidebar">
          {navItems.map((item) => (
            <div key={item.label}
              className={`menu-item${item.active ? " active" : ""}`}
              onClick={() => navigate(item.path)}
              style={{ cursor: "pointer" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`} /></span>
              {item.label}
            </div>
          ))}
        </div>

        <div className="content">
          <button onClick={() => navigate(-1)} style={{
            background: "none", border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8,
            color: "var(--primary)", fontSize: 14, fontWeight: 700,
            fontFamily: "Nunito, sans-serif", padding: "2px 0", marginBottom: 8,
          }}>
            <i className="fa-solid fa-arrow-left" /> กลับ
          </button>

          {loading ? (
            <div style={{ textAlign: "center", padding: "80px", color: "var(--text-muted)" }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 28, marginBottom: 12, display: "block", color: "var(--primary)" }} />
              <div style={{ fontSize: 14 }}>กำลังโหลดข้อมูล...</div>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 12 }}>

                {/* Profile Card */}
                <div className="big-card" style={{ padding: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
                    <div style={{
                      width: 68, height: 68, borderRadius: "50%", flexShrink: 0,
                      backgroundImage: `url(${nurse?.userId?.profileImage || "https://i.pravatar.cc/150"})`,
                      backgroundSize: "cover", backgroundPosition: "center",
                      border: "3px solid var(--primary-light)",
                      boxShadow: "0 0 0 3px var(--primary-glow)",
                    }} />
                    <div>
                      <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 17, color: "var(--text-primary)", marginBottom: 3 }}>
                        {nurse?.userId?.name || "ไม่ระบุชื่อ"}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: "var(--primary-light)", color: "var(--primary)" }}>
                        พยาบาลวิชาชีพ
                      </span>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                        ID: {nurse?.nurseCode || nurse?._id?.slice(-6) || "-"}
                      </div>
                    </div>
                  </div>
                  <div style={{ height: 1, background: "var(--border)", marginBottom: 20 }} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {statItems.map((item, idx) => (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div className={`icon-box ${item.colorClass}`} style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0 }}>
                          <i className={`fa-solid ${item.icon}`} />
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>{item.label}</div>
                          <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 15, color: "var(--text-primary)" }}>
                            {item.value}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Elderly List */}
                <div className="big-card" style={{ padding: 20 }}>
                  <div className="big-card-header">
                    <div className="big-card-title">
                      <i className="fa-solid fa-users" style={{ marginRight: 8, color: "var(--primary)" }} />
                      รายชื่อผู้สูงอายุในความดูแล
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: "var(--primary-light)", color: "var(--primary)" }}>
                      {elderlyList.length} คน
                    </span>
                  </div>
                  {elderlyList.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                      <i className="fa-solid fa-user-slash" style={{ fontSize: 28, marginBottom: 10, display: "block", opacity: 0.3 }} />
                      <div style={{ fontSize: 13 }}>ไม่มีผู้สูงอายุในความดูแล</div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 280, overflowY: "auto" }}>
                      {elderlyList.map((el, i) => (
                        <div key={el._id || i} style={{
                          display: "flex", alignItems: "center", gap: 12,
                          padding: "10px 12px", borderRadius: 10,
                          background: "var(--surface-2)", border: "1px solid var(--border)",
                          transition: "var(--transition)",
                        }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-light)"; e.currentTarget.style.borderColor = "rgba(79,126,255,0.2)"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--surface-2)"; e.currentTarget.style.borderColor = "var(--border)"; }}>
                          <div style={{
                            width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                            backgroundImage: `url(${el.userId?.profileImage || `https://i.pravatar.cc/150?u=${i}`})`,
                            backgroundSize: "cover", backgroundPosition: "center",
                            border: "2px solid var(--border)",
                          }} />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>
                              {el.userId?.name || "ไม่ระบุชื่อ"}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                              {el.age ? `อายุ ${el.age} ปี` : ""}
                              {el.room ? ` · ห้อง ${el.room}` : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── TABLE SECTION ── */}
              <div className="big-card" style={{
                padding: 0, overflow: "hidden",
                flex: 1, minHeight: "420px",
                display: "flex", flexDirection: "column",
              }}>
                {/* Tab Header */}
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "0 22px",
                  borderBottom: "1px solid var(--border)",
                  background: "linear-gradient(135deg, var(--primary-light), var(--surface))",
                }}>
                  <div style={{ display: "flex", gap: 0 }}>
                    {tabs.map((tab) => {
                      const isActive = activeTab === tab.key;
                      return (
                        <button key={tab.key}
                          onClick={() => { setActiveTab(tab.key); setSearchText(""); }}
                          style={{
                            display: "flex", alignItems: "center", gap: 7,
                            padding: "16px 20px",
                            border: "none", background: "transparent", cursor: "pointer",
                            fontSize: 13, fontWeight: isActive ? 700 : 500,
                            color: isActive ? "var(--primary)" : "var(--text-muted)",
                            borderBottom: isActive ? "2px solid var(--primary)" : "2px solid transparent",
                            transition: "all 0.18s", fontFamily: "Nunito, sans-serif", marginBottom: "-1px",
                          }}
                          onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = "var(--text-secondary)"; }}
                          onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = "var(--text-muted)"; }}
                        >
                          <i className={`fa-solid ${tab.icon}`} style={{ fontSize: 12 }} />
                          {tab.label}
                          <span style={{
                            fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 20,
                            background: isActive ? "var(--primary)" : "var(--surface-2)",
                            color: isActive ? "#fff" : "var(--text-muted)", transition: "all 0.18s",
                          }}>
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", background: "var(--surface)", borderRadius: 8, padding: "7px 12px", gap: 8, border: "1px solid var(--border)" }}>
                    <i className="fa-solid fa-magnifying-glass" style={{ color: "var(--text-muted)", fontSize: 12 }} />
                    <input type="text" placeholder="ค้นหา..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      style={{
                        border: "none", background: "transparent", outline: "none",
                        fontSize: 13, width: 180, color: "var(--text-primary)", fontFamily: "Nunito, sans-serif",
                      }}
                    />
                  </div>
                </div>

                {/* Table Content */}
                <div style={{ overflowX: "auto", overflowY: "auto", maxHeight: "500px", flex: 1 }}>

                  {/* ── CARE REPORTS TABLE ── */}
                  {activeTab === "care" && (
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
                      <colgroup>
                        <col style={{ width: "13%" }} />
                        <col style={{ width: "18%" }} />
                        <col style={{ width: "35%" }} />
                        <col style={{ width: "16%" }} />
                        <col style={{ width: "18%" }} />
                      </colgroup>
                      <thead>
                        <tr style={{ background: "var(--surface-2)" }}>
                          {["วันที่", "ผู้สูงอายุ", "รายละเอียด", "อารมณ์", "สถานะ"].map((h) => (
                            <th key={h} style={{
                              textAlign: "left", padding: "12px 16px",
                              fontSize: 11, fontWeight: 700, color: "var(--text-muted)",
                              textTransform: "uppercase", letterSpacing: "0.5px",
                              borderBottom: "1px solid var(--border)",
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {paginated.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: "center", padding: "50px", color: "var(--text-muted)" }}>
                              <i className="fa-solid fa-folder-open" style={{ fontSize: 28, marginBottom: 10, display: "block", opacity: 0.3 }} />
                              <div style={{ fontSize: 13 }}>ไม่พบบันทึกการดูแล</div>
                            </td>
                          </tr>
                        ) : paginated.map((rep, idx) => {
                          const isCompleted = rep.status === "completed";
                          return (
                            <tr key={rep._id || idx}
                              style={{ borderBottom: "1px solid var(--border)", transition: "var(--transition)" }}
                              onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-2)"}
                              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                              <td style={{ padding: "13px 16px", fontSize: 13, color: "var(--text-secondary)" }}>
                                <i className="fa-regular fa-calendar" style={{ marginRight: 6, color: "var(--text-muted)" }} />
                                {formatDate(rep.date)}
                              </td>
                              <td style={{ padding: "13px 16px" }}>
                                <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)" }}>
                                  {rep.elderlyName}
                                </span>
                              </td>
                              <td style={{ padding: "13px 16px", fontSize: 13, color: "var(--text-secondary)", maxWidth: 280 }}>
                                <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {rep.detail || rep.description || rep.note || rep.summary || "-"}
                                </div>
                              </td>
                              {/* ★ MOOD COLUMN */}
                              <td style={{ padding: "13px 16px" }}>
                                {renderMoodBadge(rep.mood)}
                              </td>
                              <td style={{ padding: "13px 16px" }}>
                                <span className={`status-tag ${isCompleted ? "st-green" : "st-yellow"}`}>
                                  <i className={`fa-solid ${isCompleted ? "fa-circle-check" : "fa-clock"}`} />
                                  {isCompleted ? "เสร็จสิ้น" : rep.status || "บันทึกแล้ว"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}

                  {/* ── EVALUATIONS TABLE ── */}
                  {activeTab === "eval" && (
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
                      <colgroup>
                        <col style={{ width: "14%" }} />
                        <col style={{ width: "20%" }} />
                        <col style={{ width: "16%" }} />
                        <col style={{ width: "20%" }} />
                        <col style={{ width: "30%" }} />
                      </colgroup>
                      <thead>
                        <tr style={{ background: "var(--surface-2)" }}>
                          {["วันที่", "ผู้สูงอายุ", "คะแนน", "ประเมินโดย", "ความคิดเห็น"].map((h) => (
                            <th key={h} style={{
                              textAlign: "left", padding: "12px 16px",
                              fontSize: 11, fontWeight: 700, color: "var(--text-muted)",
                              textTransform: "uppercase", letterSpacing: "0.5px",
                              borderBottom: "1px solid var(--border)",
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {paginated.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: "center", padding: "50px", color: "var(--text-muted)" }}>
                              <i className="fa-solid fa-star" style={{ fontSize: 28, marginBottom: 10, display: "block", opacity: 0.2 }} />
                              <div style={{ fontSize: 13 }}>ยังไม่มีการประเมิน</div>
                            </td>
                          </tr>
                        ) : paginated.map((ev, idx) => (
                          <tr key={ev._id || idx}
                            style={{ borderBottom: "1px solid var(--border)", transition: "var(--transition)" }}
                            onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-2)"}
                            onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                            <td style={{ padding: "13px 16px", fontSize: 13, color: "var(--text-secondary)" }}>
                              <i className="fa-regular fa-calendar" style={{ marginRight: 6, color: "var(--text-muted)" }} />
                              {formatDate(ev.date || ev.createdAt)}
                            </td>
                            <td style={{ padding: "13px 16px" }}>
                              <span style={{ fontWeight: 700, fontSize: 13, color: "var(--text-primary)" }}>
                                {ev.elderlyName}
                              </span>
                            </td>
                            <td style={{ padding: "13px 16px" }}>
                              {ev.rating ? renderStarsSmall(ev.rating) : <span style={{ color: "var(--text-muted)", fontSize: 12 }}>-</span>}
                            </td>
                            <td style={{ padding: "13px 16px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                {typeof ev.relative === "object" && ev.relative?.profileImage &&(
                                  <div style={{
                                    width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                                    backgroundImage: `url(${ev.relative.profileImage})`,
                                    backgroundSize: "cover", border: "1px solid var(--border)",
                                  }} />
                                )}
                                <span style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 600 }}>
                                  {(typeof ev.relative === "object" ? ev.relative?.name : null) || "ไม่ระบุ"}
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: "13px 16px", fontSize: 13, color: "var(--text-secondary)", maxWidth: 260 }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {ev.comment || ev.feedback || ev.note || ev.detail || (
                                  <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>ไม่มีความคิดเห็น</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Pagination */}
                <div style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "14px 20px", borderTop: "1px solid var(--border)",
                  background: "var(--surface-2)", marginTop: "auto", flexShrink: 0,
                }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Showing {filtered.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to{" "}
                    {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} records
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}
                      className="p-nav" style={{ opacity: currentPage === 1 ? 0.4 : 1, cursor: currentPage === 1 ? "not-allowed" : "pointer" }}>
                      <i className="fa-solid fa-chevron-left" style={{ fontSize: 11 }} />
                    </button>
                    {[...Array(totalPages)].map((_, i) => (
                      <button key={i} onClick={() => setCurrentPage(i + 1)}
                        className={`p-num${currentPage === i + 1 ? " active" : ""}`}>
                        {i + 1}
                      </button>
                    ))}
                    <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages || totalPages === 0}
                      className="p-nav"
                      style={{ opacity: currentPage === totalPages || totalPages === 0 ? 0.4 : 1, cursor: currentPage === totalPages ? "not-allowed" : "pointer" }}>
                      <i className="fa-solid fa-chevron-right" style={{ fontSize: 11 }} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bottombar">
        {navItems.map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => navigate(item.path)}>
            <div><i className={`fa-solid ${item.icon}`} /></div>
            <div>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminReportsEstimateDetail;
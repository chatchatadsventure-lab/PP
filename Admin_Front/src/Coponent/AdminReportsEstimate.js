import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";
import NotificationBell from "./NotificationBell";

const API_URL = "https://se-project-oldiecare.onrender.com";

const AdminReportsEstimate = () => {
  const [adminData, setAdminData] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ totalStaff: 0, avgRating: 0, totalEvaluations: 0 });
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;
  const navigate = useNavigate();

  const fetchAdmin = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) setAdminData(data);
    } catch (err) { console.error(err); }
  };

  const fetchNursesWithEvaluations = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const nursesRes = await fetch(`${API_URL}/api/users/nurses`, { headers });
      const nurses = await nursesRes.json();
      if (!nursesRes.ok || !Array.isArray(nurses)) { setLoading(false); return; }

      const staffWithStats = await Promise.all(nurses.map(async (nurse) => {
        const nurseId = nurse._id;
        const elderlyRes = await fetch(`${API_URL}/api/elderlies/assigned/${nurseId}`, { headers });
        const elderlyList = await elderlyRes.json();
        const patients = Array.isArray(elderlyList) ? elderlyList : [];
        const evalResults = await Promise.all(patients.map(async (elderly) => {
          const evalRes = await fetch(`${API_URL}/api/evaluations/${elderly._id}`, { headers });
          const evalData = await evalRes.json();
          return evalRes.ok ? evalData : { total: 0, avgRating: 0 };
        }));
        const totalEvals = evalResults.reduce((sum, e) => sum + e.total, 0);
        const weightedSum = evalResults.reduce((sum, e) => sum + e.avgRating * e.total, 0);
        const nurseAvg = totalEvals > 0 ? parseFloat((weightedSum / totalEvals).toFixed(1)) : 0;
        return {
          _id: nurseId,
          name: nurse.userId?.name || "Unknown",
          profileImage: nurse.userId?.profileImage || "https://i.pravatar.cc/150",
          nurseCode: nurse.nurseCode || "-",
          patientCount: patients.length,
          totalEvaluations: totalEvals,
          avgRating: nurseAvg,
        };
      }));

      const totalStaff = staffWithStats.length;
      const allEvals = staffWithStats.reduce((sum, s) => sum + s.totalEvaluations, 0);
      const overallAvg = totalStaff > 0 ? parseFloat((staffWithStats.reduce((sum, s) => sum + s.avgRating, 0) / totalStaff).toFixed(1)) : 0;
      setSummary({ totalStaff, avgRating: overallAvg, totalEvaluations: allEvals });
      setStaffList(staffWithStats);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAdmin(); fetchNursesWithEvaluations(); }, [fetchNursesWithEvaluations]);

  const filtered = staffList.filter((s) => s.name.toLowerCase().includes(searchText.toLowerCase()));
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const renderStars = (score) => {
    const full = Math.floor(score);
    const half = score - full >= 0.5;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
        {[...Array(5)].map((_, i) => (
          <i key={i} className={i < full ? "fa-solid fa-star" : i === full && half ? "fa-solid fa-star-half-stroke" : "fa-regular fa-star"}
            style={{ color: "#f59e0b", fontSize: 13 }} />
        ))}
        <span style={{ fontWeight: 700, marginLeft: 5, fontSize: 13, color: "var(--text-primary)" }}>{score}</span>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>/5.0</span>
      </div>
    );
  };

  const summaryCards = [
    { icon: "fa-user-nurse", colorClass: "blue", label: "Total Nurses", value: summary.totalStaff },
    { icon: "fa-star", colorClass: "yellow", label: "Average Rating", value: summary.avgRating, suffix: " / 5.0" },
    { icon: "fa-comment-dots", colorClass: "purple", label: "Total Evaluations", value: summary.totalEvaluations },
  ];

  return (
    <div className="admin-user-wrapper">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      {/* Top Bar */}
      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box"><img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} /></div>
          <div>Admin Reports</div>
        </div>
        <div className="topbar-right">
          {/*<NotificationBell />*/}
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info"><div className="name">{adminData?.username || "Loading..."}</div><div className="role">Administrator</div></div>
        </div>
      </div>

      <div className="container">
        {/* Sidebar */}
        <div className="sidebar">
          {[
            { label: "Dashboard", icon: "fa-chart-line",  path: "/Dashboard" },
            { label: "Users",     icon: "fa-people-group", path: "/User" },
            { label: "Reports",   icon: "fa-chart-bar",   active: true },
            { label: "Tasks",     icon: "fa-tasks",       path: "/Task" },
            { label: "Setting",   icon: "fa-cog",         path: "/Setting" },
          ].map((item) => (
            <div key={item.label} className={`menu-item${item.active ? " active" : ""}`}
              onClick={() => item.path && navigate(item.path)} style={{ cursor: item.path ? "pointer" : "default" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`} /></span>{item.label}
            </div>
          ))}
        </div>

        <div className="content">
          {/* Summary Cards */}
          <div className="cards" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            {summaryCards.map((card, i) => (
              <div className="card" key={i}>
                <div className="card-header">
                  <div className={`icon-box ${card.colorClass}`}><i className={`fa-solid ${card.icon}`} /></div>
                </div>
                <div className="title">{card.label}</div>
                <div className="number">
                  {loading ? <span style={{ fontSize: 20, color: "var(--text-muted)" }}>—</span> : (
                    <>{card.value}{card.suffix && <span style={{ fontSize: 16, color: "var(--text-muted)", fontWeight: 500 }}>{card.suffix}</span>}</>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Staff Table */}
          <div className="big-card" style={{ 
            display: "flex", 
            flexDirection: "column",
            flex: 1,
            minHeight: "420px",
            padding: 0,
            overflow: "hidden"
          }}>
            <div className="big-card-header" style={{ padding: "18px 22px 16px" }}>
              <div className="big-card-title">Nurse List</div>
              <div style={{ position: "relative", width: 260 }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12 }}></i>
                <input type="text" placeholder="Search nurses..." className="search-input"
                  style={{ paddingLeft: 32 }} value={searchText}
                  onChange={(e) => { setSearchText(e.target.value); setCurrentPage(1); }} />
              </div>
            </div>

            <div style={{ 
                flex: 1, 
                display: "flex", 
                flexDirection: "column",
                overflow: "hidden"
              }}>
                {loading ? (
                <div style={{ textAlign: "center", padding: "60px", color: "var(--text-muted)" }}>
                  <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 24, marginBottom: 10 }} />
                  <div style={{ fontSize: 13 }}>Loading data...</div>
                </div>
              ) : (
                <>
                  <div style={{ overflowX: "auto", overflowY: "auto", flex: 1 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "var(--surface-2)" }}>
                      <tr>
                        <th>Nurse</th>
                        <th>Nurse Code</th>
                        <th>Avg. Rating</th>
                        <th>Patients</th>
                        <th>Evaluations</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.length === 0 ? (
                        <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>No nurses found</td></tr>
                      ) : paginated.map((nurse, index) => (
                        <tr key={nurse._id || index}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ width: 38, height: 38, borderRadius: "50%", backgroundImage: `url(${nurse.profileImage})`, backgroundSize: "cover", backgroundPosition: "center", border: "2px solid var(--border)", flexShrink: 0 }} />
                              <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>{nurse.name}</span>
                            </div>
                          </td>
                          <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{nurse.nurseCode}</td>
                          <td>{nurse.avgRating > 0 ? renderStars(nurse.avgRating) : <span style={{ color: "var(--text-muted)", fontSize: 12 }}>No rating yet</span>}</td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <div style={{ background: "var(--primary-light)", color: "var(--primary)", padding: "3px 12px", borderRadius: 20, fontSize: 13, fontWeight: 700 }}>
                                {nurse.patientCount}
                              </div>
                              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>patients</span>
                            </div>
                          </td>
                          <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{nurse.totalEvaluations} times</td>
                          <td>
                            <button onClick={() => navigate(`/NurseDetail/${nurse._id}`)}
                              style={{ background: "var(--primary-light)", color: "var(--primary)", border: "none", padding: "7px 16px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "all 0.15s" }}
                              onMouseEnter={(e) => { e.target.style.background = "var(--primary)"; e.target.style.color = "#fff"; }}
                              onMouseLeave={(e) => { e.target.style.background = "var(--primary-light)"; e.target.style.color = "var(--primary)"; }}>
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                  {/* Pagination */}
                   <div style={{ 
                      display: "flex", justifyContent: "space-between", alignItems: "center", 
                      padding: "16px 20px", borderTop: "1px solid var(--border)", 
                      fontSize: 13, color: "var(--text-muted)",
                      marginTop: "auto",   // เพิ่ม
                      flexShrink: 0,       // เพิ่ม
                      background: "var(--surface-2)"  // เพิ่ม
                    }}>
                    <div>Showing {filtered.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} nurses</div>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}
                        style={{ padding: "6px 12px", border: "1px solid var(--border)", borderRadius: 6, background: currentPage === 1 ? "var(--surface-2)" : "var(--surface)", cursor: currentPage === 1 ? "not-allowed" : "pointer", opacity: currentPage === 1 ? 0.4 : 1, color: "var(--text-secondary)" }}>
                        <i className="fa-solid fa-chevron-left" />
                      </button>
                      {[...Array(totalPages)].map((_, i) => (
                        <button key={i} onClick={() => setCurrentPage(i + 1)}
                          style={{ padding: "6px 12px", background: currentPage === i + 1 ? "var(--primary)" : "var(--surface)", color: currentPage === i + 1 ? "white" : "var(--text-secondary)", border: "1px solid var(--border)", borderRadius: 6, cursor: "pointer", fontWeight: 700 }}>
                          {i + 1}
                        </button>
                      ))}
                      <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || totalPages === 0}
                        style={{ padding: "6px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--surface)", cursor: currentPage === totalPages ? "not-allowed" : "pointer", opacity: currentPage === totalPages || totalPages === 0 ? 0.4 : 1, color: "var(--text-secondary)" }}>
                        <i className="fa-solid fa-chevron-right" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bottombar">
        {[
          { label: "Dashboard", icon: "fa-chart-line",  path: "/Dashboard" },
          { label: "Users",     icon: "fa-people-group", path: "/User" },
          { label: "Reports",   icon: "fa-chart-bar",   active: true },
          { label: "Tasks",     icon: "fa-tasks",       path: "/Task" },
          { label: "Setting",   icon: "fa-cog",         path: "/Setting" },
        ].map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => item.path && navigate(item.path)}>
            <i className={`fa-solid ${item.icon}`} /><div>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminReportsEstimate;
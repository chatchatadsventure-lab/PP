import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";
import NotificationBell from "./NotificationBell";

const API_URL = "https://se-project-oldiecare.onrender.com";
const MAX_PATIENT = 3;

/* ─── Specialization Tooltip ─────────────────────────────── */
const NurseTooltip = ({ nurse, visible, anchorRef }) => {
  const tooltipRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (visible && anchorRef?.current && tooltipRef?.current) {
      const anchor = anchorRef.current.getBoundingClientRect();
      const tooltip = tooltipRef.current.getBoundingClientRect();
      const scrollY = window.scrollY || document.documentElement.scrollTop;

      let left = anchor.right + 12;
      if (left + tooltip.width > window.innerWidth - 8) {
        left = anchor.left - tooltip.width - 12;
      }
      const top = anchor.top + scrollY + anchor.height / 2 - tooltip.height / 2;
      setPos({ top, left });
    }
  }, [visible, nurse]);

  if (!visible || !nurse) return null;

  const specs = nurse.specializations?.length
    ? nurse.specializations
    : nurse.specialization
    ? [nurse.specialization]
    : ["General Care"];

  const expYears = nurse.experienceYears || nurse.experience || null;
  const certifications = nurse.certifications || [];
  const bio = nurse.bio || null;

  return (
    <div
      ref={tooltipRef}
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        zIndex: 9999,
        width: 240,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 14,
        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        padding: "14px 16px",
        pointerEvents: "none",
        animation: "tooltipFadeIn 0.18s ease",
      }}
    >
      <div style={{
        position: "absolute", left: -7, top: "50%", transform: "translateY(-50%)",
        width: 0, height: 0, borderTop: "7px solid transparent",
        borderBottom: "7px solid transparent", borderRight: "7px solid var(--border)",
      }} />
      <div style={{
        position: "absolute", left: -6, top: "50%", transform: "translateY(-50%)",
        width: 0, height: 0, borderTop: "7px solid transparent",
        borderBottom: "7px solid transparent", borderRight: "7px solid var(--surface)",
      }} />

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <img
          src={nurse.profileImage || "https://i.pravatar.cc/100"}
          alt=""
          style={{ width: 38, height: 38, borderRadius: "50%", border: "2px solid var(--primary)", objectFit: "cover" }}
        />
        <div>
          <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 700, fontSize: 13, color: "var(--text-primary)" }}>
            {nurse.name || "Unknown Nurse"}
          </div>
          {expYears && (
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 1 }}>
              <i className="fa-solid fa-briefcase" style={{ marginRight: 4, fontSize: 10 }} />
              {expYears} yr{expYears !== 1 ? "s" : ""} experience
            </div>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
          <i className="fa-solid fa-stethoscope" style={{ marginRight: 5 }} />Specialization
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {specs.map((s, i) => (
            <span key={i} style={{
              background: "var(--primary-light)", color: "var(--primary)",
              padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
            }}>{s}</span>
          ))}
        </div>
      </div>

      {certifications.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
            <i className="fa-solid fa-certificate" style={{ marginRight: 5 }} />Certifications
          </div>
          {certifications.map((c, i) => (
            <div key={i} style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 2, display: "flex", alignItems: "center", gap: 5 }}>
              <i className="fa-solid fa-check" style={{ color: "var(--emerald)", fontSize: 9 }} />{c}
            </div>
          ))}
        </div>
      )}

      {bio && (
        <div style={{ fontSize: 11, color: "var(--text-muted)", fontStyle: "italic", borderTop: "1px solid var(--border)", paddingTop: 8, lineHeight: 1.5 }}>
          "{bio}"
        </div>
      )}

      <div style={{
        borderTop: certifications.length || bio ? "none" : "1px solid var(--border)",
        paddingTop: certifications.length || bio ? 0 : 8,
        marginTop: certifications.length || bio ? 0 : 8,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Patient Load
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {[...Array(MAX_PATIENT)].map((_, i) => (
            <span key={i} style={{
              display: "inline-block", width: 9, height: 9, borderRadius: "50%",
              background: i < (nurse.patientCount || 0) ? "var(--primary)" : "var(--border)",
            }} />
          ))}
          <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 4, fontWeight: 600 }}>
            {nurse.patientCount || 0}/{MAX_PATIENT}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ─── Nurse Card ──────────────────────────────────────────── */
const NurseCard = ({ n, isFull, onAssign, loading, onHover, onLeave }) => {
  const cardRef = useRef(null);
  return (
    <div
      ref={cardRef}
      onMouseEnter={() => onHover(n, cardRef)}
      onMouseLeave={onLeave}
      style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "12px 14px", borderRadius: 10, border: "1px solid var(--border)",
        background: isFull ? "var(--surface-2)" : "var(--surface)", marginBottom: 8,
        opacity: isFull ? 0.6 : 1, transition: "all 0.15s", cursor: "default",
      }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <img src={n.profileImage || "https://i.pravatar.cc/100"} alt=""
          style={{ width: 40, height: 40, borderRadius: "50%", border: "2px solid var(--border)" }} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>{n.name || "No Name"}</div>
          <div style={{ fontSize: 11, marginTop: 2 }}>
            {[...Array(MAX_PATIENT)].map((_, i) => (
              <span key={i} style={{
                display: "inline-block", width: 8, height: 8, borderRadius: "50%",
                marginRight: 3, background: i < (n.patientCount || 0) ? "var(--primary)" : "var(--border)",
              }} />
            ))}
            <span style={{ color: "var(--text-muted)", fontSize: 11, marginLeft: 4 }}>
              {n.patientCount || 0}/{MAX_PATIENT}
            </span>
          </div>
          {(n.specializations?.[0] || n.specialization) && (
            <div style={{ marginTop: 4 }}>
              <span style={{
                background: "var(--primary-light)", color: "var(--primary)",
                padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 600,
              }}>
                <i className="fa-solid fa-stethoscope" style={{ marginRight: 4, fontSize: 9 }} />
                {n.specializations?.[0] || n.specialization}
                {(n.specializations?.length > 1) && ` +${n.specializations.length - 1}`}
              </span>
            </div>
          )}
        </div>
      </div>
      <button
        disabled={isFull || loading}
        onClick={() => onAssign()}
        style={{
          background: isFull ? "var(--border)" : "var(--primary)",
          color: isFull ? "var(--text-muted)" : "#fff",
          border: "none", padding: "7px 16px", borderRadius: 8,
          cursor: isFull ? "not-allowed" : "pointer",
          fontWeight: 700, fontSize: 12,
          boxShadow: isFull ? "none" : "var(--shadow-primary)",
          transition: "all 0.15s", flexShrink: 0,
        }}
      >
        {isFull ? "Full" : "Assign"}
      </button>
    </div>
  );
};

/* ─── Main Component ──────────────────────────────────────── */
const AdminTaskMain = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [elderlies, setElderlies] = useState([]);
  const [selectedElderly, setSelectedElderly] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingElderly, setLoadingElderly] = useState(false);
  const [adminData, setAdminData] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // ─── Pagination ───────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 4;

  // Tooltip state
  const [hoveredNurse, setHoveredNurse] = useState(null);
  const [hoveredAnchorRef, setHoveredAnchorRef] = useState(null);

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

  const fetchElderlies = async () => {
    try {
      setLoadingElderly(true);
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/users/elderly`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setElderlies(data);
    } catch (err) { console.error(err); } finally { setLoadingElderly(false); }
  };

  const loadNurses = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/recommend-nurses`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("load nurse failed");
      setNurses(await res.json());
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAdmin(); fetchElderlies(); loadNurses(); }, []);

  const openAssignModal = async (elderly) => {
    setSelectedElderly(elderly); setShowModal(true); loadNurses();
  };

  const assignNurse = async (elderlyId, nurseId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/elderly/assign-nurse`, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ elderlyId, nurseId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Assign failed");
      alert("Assigned successfully");
      loadNurses(); fetchElderlies(); setShowModal(false);
    } catch (err) { alert(err.message); } finally { setLoading(false); }
  };

  // Reset to page 1 when search changes
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const filteredElderlies = elderlies.filter((e) => {
    const name = e.userId?.name?.toLowerCase() || "";
    const email = e.userId?.email?.toLowerCase() || "";
    return name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
  });

  // ─── Pagination calculations ──────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredElderlies.length / ITEMS_PER_PAGE));
  const paginatedElderlies = filteredElderlies.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="admin-user-wrapper">
      <style>{`
        @keyframes tooltipFadeIn {
          from { opacity: 0; transform: translateX(-6px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .pagination-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          font-family: Outfit, sans-serif;
        }
        .pagination-btn:hover:not(:disabled) {
          background: var(--primary-light);
          color: var(--primary);
          border-color: var(--primary);
        }
        .pagination-btn.active {
          background: var(--primary);
          color: #fff;
          border-color: var(--primary);
          box-shadow: var(--shadow-primary);
        }
        .pagination-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
      `}</style>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box"><img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} /></div>
          <div>Admin Tasks</div>
        </div>
        <div className="topbar-right">
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info"><div className="name">{adminData?.username || "Loading..."}</div><div className="role">Administrator</div></div>
        </div>
      </div>

      <div className="container">
        <div className="sidebar">
          {[
            { label: "Dashboard", icon: "fa-chart-line",   path: "/Dashboard" },
            { label: "Users",     icon: "fa-people-group", path: "/User" },
            { label: "Reports",   icon: "fa-chart-bar",    path: "/Report" },
            { label: "Tasks",     icon: "fa-tasks",        active: true },
            { label: "Setting",   icon: "fa-cog",          path: "/Setting" },
          ].map((item) => (
            <div key={item.label} className={`menu-item${item.active ? " active" : ""}`}
              onClick={() => item.path && navigate(item.path)} style={{ cursor: item.path ? "pointer" : "default" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`}></i></span>{item.label}
            </div>
          ))}
        </div>

        <div className="content">
          <div className="big-card">
            <div className="big-card-header">
              <div className="big-card-title">Nurse Assignment</div>
              <div style={{ position: "relative" }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12 }}></i>
                <input type="text" placeholder="Search elderly..." className="search-input"
                  style={{ paddingLeft: 32, width: 220 }}
                  value={searchTerm} onChange={handleSearchChange} />
              </div>
            </div>

            <div style={{ padding: "0 4px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ width: "40%" }}>Elderly</th>
                    <th style={{ width: "45%" }}>Assigned Nurse</th>
                    <th style={{ width: "15%", textAlign: "center" }}>Assign</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingElderly ? (
                    <tr><td colSpan="3" style={{ textAlign: "center", padding: 40 }}>
                      <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 20, color: "var(--text-muted)" }}></i>
                    </td></tr>
                  ) : filteredElderlies.length === 0 ? (
                    <tr><td colSpan="3" style={{ textAlign: "center", padding: 40, color: "var(--text-muted)", fontSize: 13 }}>No elderly found</td></tr>
                  ) : paginatedElderlies.map((e) => {
                    const nurseObj = nurses.find((n) => n.id === (e.assignedNurse?._id || e.assignedNurse));
                    return (
                      <tr key={e._id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <img src={e.userId?.profileImage || "https://i.pravatar.cc/100"} alt=""
                              style={{ width: 36, height: 36, borderRadius: "50%", border: "2px solid var(--border)" }} />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>{e.userId?.name}</div>
                              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{e.userId?.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {e.assignedNurse ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <img src={nurseObj?.profileImage || "https://i.pravatar.cc/100"} alt=""
                                style={{ width: 30, height: 30, borderRadius: "50%", border: "2px solid var(--border)" }} />
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{nurseObj?.name || "Unknown Nurse"}</div>
                                <div style={{ fontSize: 11 }}>
                                  <span style={{ background: "var(--emerald-light)", color: "var(--emerald)", padding: "1px 8px", borderRadius: 10, fontSize: 10, fontWeight: 700 }}>Assigned</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span style={{ background: "var(--amber-light)", color: "var(--amber)", padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 4 }}></i>Not assigned
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: "center", width: "15%" }}>
                          <button className="btn-edit-icon" onClick={() => openAssignModal(e)} title="Assign nurse"
                            style={{ width: 34, height: 34, borderRadius: 8, background: "var(--primary-light)", color: "var(--primary)", border: "none", cursor: "pointer", fontSize: 14, transition: "all 0.15s" }}
                            onMouseEnter={(ev) => { ev.target.style.background = "var(--primary)"; ev.target.style.color = "#fff"; }}
                            onMouseLeave={(ev) => { ev.target.style.background = "var(--primary-light)"; ev.target.style.color = "var(--primary)"; }}>
                            <i className="fa-solid fa-pen-to-square"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ─── Pagination ─────────────────────────────────────── */}
            {!loadingElderly && filteredElderlies.length > 0 && (
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "16px 4px 4px", borderTop: "1px solid var(--border)", marginTop: 8,
              }}>
                {/* Info text */}
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  Showing{" "}
                  <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                    {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredElderlies.length)}
                  </span>
                  {" "}of{" "}
                  <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{filteredElderlies.length}</span>
                </div>

                {/* Page buttons */}
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {/* Prev */}
                  <button
                    className="pagination-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                    title="Previous page"
                  >
                    <i className="fa-solid fa-chevron-left" style={{ fontSize: 11 }} />
                  </button>

                  {/* Page numbers */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    // Show first, last, current, and neighbours; collapse others to "…"
                    const show =
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1;
                    const showEllipsisBefore = page === currentPage - 2 && currentPage - 2 > 1;
                    const showEllipsisAfter  = page === currentPage + 2 && currentPage + 2 < totalPages;

                    if (!show) return null;
                    return (
                      <React.Fragment key={page}>
                        {showEllipsisBefore && (
                          <span style={{ color: "var(--text-muted)", fontSize: 13, padding: "0 2px" }}>…</span>
                        )}
                        <button
                          className={`pagination-btn${page === currentPage ? " active" : ""}`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                        {showEllipsisAfter && (
                          <span style={{ color: "var(--text-muted)", fontSize: 13, padding: "0 2px" }}>…</span>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Next */}
                  <button
                    className="pagination-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    title="Next page"
                  >
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: 11 }} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setHoveredNurse(null); }}>
          <div style={{
            background: "var(--surface)", borderRadius: 20, width: 440, maxHeight: "80vh",
            overflowY: "auto", padding: 24, boxShadow: "var(--shadow-lg)", animation: "slideUp 0.25s ease",
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: "Outfit, sans-serif", fontWeight: 800, fontSize: 17, color: "var(--text-primary)" }}>
                  Assign Nurse
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                  for {selectedElderly?.userId?.name || "Unknown"}
                </div>
              </div>
              <button onClick={() => { setShowModal(false); setHoveredNurse(null); }}
                style={{ width: 32, height: 32, border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface-2)", cursor: "pointer", color: "var(--text-secondary)", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
                ✕
              </button>
            </div>

            <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
              <i className="fa-solid fa-circle-info" style={{ color: "var(--primary)", fontSize: 12 }} />
              Hover over a nurse to see their specialization details
            </div>

            {nurses.length === 0 ? (
              <div style={{ textAlign: "center", padding: 30, color: "var(--text-muted)" }}>No nurses available</div>
            ) : nurses.sort((a, b) => (a.patientCount || 0) - (b.patientCount || 0)).map((n) => {
              const isFull = (n.patientCount || 0) >= MAX_PATIENT;
              return (
                <NurseCard
                  key={n.id}
                  n={n}
                  isFull={isFull}
                  loading={loading}
                  onAssign={() => assignNurse(selectedElderly._id, n.id)}
                  onHover={(nurse, ref) => { setHoveredNurse(nurse); setHoveredAnchorRef(ref); }}
                  onLeave={() => setHoveredNurse(null)}
                />
              );
            })}
          </div>
        </div>
      )}

      <NurseTooltip nurse={hoveredNurse} visible={!!hoveredNurse} anchorRef={hoveredAnchorRef} />

      <div className="bottombar">
        {[
          { label: "Dashboard", icon: "fa-chart-line",   path: "/Dashboard" },
          { label: "Users",     icon: "fa-people-group", path: "/User" },
          { label: "Reports",   icon: "fa-chart-bar",    path: "/Report" },
          { label: "Tasks",     icon: "fa-tasks",        active: true },
          { label: "Setting",   icon: "fa-cog",          path: "/Setting" },
        ].map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => item.path && navigate(item.path)}>
            <i className={`fa-solid ${item.icon}`}></i><div>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminTaskMain;
import React, { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import './Component.css';
import NotificationBell from "./NotificationBell";

const API_URL = "https://se-project-oldiecare.onrender.com";

const AdminSetting = () => {
  const navigate = useNavigate();
  const [adminData, setAdminData] = useState(null);
  const [resetIdentifier, setResetIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [showEditPopup, setShowEditPopup] = useState(false);
  const [editData, setEditData] = useState({ username: "", email: "" });
  const [profileFile, setProfileFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  const token = localStorage.getItem("token");
  if (!token) navigate("/");

  const fetchAdmin = async () => {
    try {
      if (!token) return;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      setAdminData(data);
      setEditData({ username: data.username, email: data.email });
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAdmin(); }, []);

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const validatePassword = (password) => {
    if (!password) return "Password required";
    if (password.length < 8) return "Min 8 characters";
    if (!/[A-Z]/.test(password)) return "Must contain uppercase";
    if (!/[0-9]/.test(password)) return "Must contain number";
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return "Must contain special character";
    return null;
  };

  const handleResetPassword = async () => {
    if (!resetIdentifier || !newPassword) { alert("Please fill all fields"); return; }
    const err = validatePassword(newPassword);
    if (err) { alert(err); return; }
    const response = await fetch(`${API_URL}/api/reset-password`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: resetIdentifier.trim(), newPassword: newPassword.trim() }),
    });
    const data = await response.json();
    if (!response.ok) { alert(data.message || "Reset failed"); return; }
    alert("Password updated successfully ✅");
    setResetIdentifier(""); setNewPassword(""); setShowForgot(false);
  };

  const handleUpdateProfile = async () => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const fd = new FormData();
      fd.append("username", editData.username);
      fd.append("email", editData.email);
      if (profileFile) fd.append("profileImage", profileFile);
      const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: fd,
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message); return; }
      setAdminData(data.admin); setShowEditPopup(false);
      setProfileFile(null); setPreviewFile(null);
      alert("Updated successfully ✅");
    } catch (err) { console.error(err); }
  };

  const infoRows = [
    { label: "Full Name", value: adminData?.username || "" },
    { label: "Email Address", value: adminData?.email || "" },
    { label: "Created Date", value: adminData?.createdAt ? new Date(adminData.createdAt).toLocaleString() : "" },
    { label: "Last Updated", value: adminData?.updatedAt ? new Date(adminData.updatedAt).toLocaleString() : "" },
  ];

  return (
    <div className="admin-user-wrapper">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      {/* Top Bar */}
      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box"><img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} /></div>
          <div>Admin Settings</div>
        </div>
        <div className="topbar-right">
          {/*<NotificationBell />*/}
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info"><div className="name">{adminData?.username || "Loading..."}</div><div className="role">Administrator</div></div>
        </div>
      </div>

      <div className="container">
        <div className="sidebar">
          {[
            { label: "Dashboard", icon: "fa-chart-line",   path: "/Dashboard" },
            { label: "Users",     icon: "fa-people-group", path: "/User" },
            { label: "Reports",   icon: "fa-chart-bar",   path: "/Report" },
            { label: "Tasks",     icon: "fa-tasks",       path: "/task" },
            { label: "Setting",   icon: "fa-cog",         active: true },
          ].map((item) => (
            <div key={item.label} className={`menu-item${item.active ? " active" : ""}`}
              onClick={() => item.path && navigate(item.path)} style={{ cursor: item.path ? "pointer" : "default" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`}></i></span>{item.label}
            </div>
          ))}
        </div>

        <div className="content">
          <div className="settings-container">

            {/* Admin Profile Card */}
            <div className="settings-card">
              <div className="card-header">
                <h3>Admin Profile</h3>
                <button className="btn-text-blue" onClick={() => setShowEditPopup(true)}>
                  <i className="fa-solid fa-pen-to-square" style={{ marginRight: 6 }}></i>Edit Profile
                </button>
              </div>
              <div className="profile-content">
                <div className="avatar-edit">
                  <div className="avatar-large" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }}>
                    <div className="camera-icon"><i className="fa-solid fa-camera"></i></div>
                  </div>
                </div>
                <div className="form-grid" style={{ flex: 1 }}>
                  {infoRows.map((row) => (
                    <div className="input-group" key={row.label}>
                      <label>{row.label}</label>
                      <input type="text" value={row.value} readOnly className="search-input"
                        style={{ background: "var(--surface-2)", cursor: "default" }} />
                    </div>
                  ))}
                  <div className="input-group">
                    <label>Role</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px", background: "var(--primary-light)", borderRadius: "var(--radius-sm)", border: "1px solid rgba(79,126,255,0.25)" }}>
                      <i className="fa-solid fa-shield-halved" style={{ color: "var(--primary)", fontSize: 13 }}></i>
                      <span style={{ fontWeight: 700, fontSize: 13, color: "var(--primary)" }}>Administrator</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Change Password Card */}
            <div className="settings-card">
              <div className="card-header" style={{ marginBottom: 16 }}>
                <div>
                  <h3>Security</h3>
                  <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Manage your password and account security</p>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 20px", background: "var(--primary-light)", borderRadius: "var(--radius)", border: "1px solid rgba(79,126,255,0.2)" }}>
                <div className="icon-box blue"><i className="fa-solid fa-lock"></i></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>Change Password</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Update your account password securely</div>
                </div>
                <button className="btn-create" onClick={() => setShowForgot(true)}>
                  Update Password
                </button>
              </div>
            </div>

            {/* Logout Card */}
            <div className="settings-card">
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 20px", background: "var(--rose-light)", borderRadius: "var(--radius)", border: "1px solid #fecdd3" }}>
                <div className="icon-box red"><i className="fa-solid fa-right-from-bracket"></i></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>Logout from Account</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>Sign out of your current session</div>
                </div>
                <button className="btn minus" onClick={handleLogout}>Logout</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Popup */}
      {showEditPopup && (
        <div className="modal-overlay" onClick={() => setShowEditPopup(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Profile</h2>
              <button className="close-x" onClick={() => setShowEditPopup(false)}>&times;</button>
            </div>
            <div className="profile-photo-section">
              <div className="photo-circle">
                <img src={previewFile ? URL.createObjectURL(previewFile) : (adminData?.profileImage || "https://i.pravatar.cc/150")} alt="profile" />
              </div>
              <label className="upload-btn">
                <i className="fa-solid fa-camera" style={{ marginRight: 6 }}></i>Change Photo
                <input type="file" hidden onChange={(e) => { setProfileFile(e.target.files[0]); setPreviewFile(e.target.files[0]); }} />
              </label>
            </div>
            <div className="modal-form-grid">
              <div className="form-group"><label>Full Name *</label><input value={editData.username} onChange={(e) => setEditData({ ...editData, username: e.target.value })} /></div>
              <div className="form-group"><label>Email *</label><input type="email" value={editData.email} onChange={(e) => setEditData({ ...editData, email: e.target.value })} /></div>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowEditPopup(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleUpdateProfile}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Popup */}
      {showForgot && (
        <div className="popup-overlay" onClick={() => setShowForgot(false)}>
          <div className="popup-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div className="icon-box blue" style={{ width: 36, height: 36 }}><i className="fa-solid fa-lock"></i></div>
              <h3>Reset Password</h3>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>Enter your email/username and set a new password</p>
            <input type="text" placeholder="Email or Username" className="form-input"
              value={resetIdentifier} onChange={(e) => setResetIdentifier(e.target.value)} />
            <input type="password" placeholder="New Password" className="form-input"
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <div style={{ fontSize: 11, color: "var(--text-muted)", background: "var(--surface-2)", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--border)" }}>
              Password must be 8+ chars with uppercase, number, and special character
            </div>
            <div className="popup-buttons">
              <button className="btn-confirm" onClick={handleResetPassword}>Confirm</button>
              <button className="btn-cancel" onClick={() => setShowForgot(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="bottombar">
        {[
          { label: "Dashboard", icon: "fa-chart-line",   path: "/Dashboard" },
          { label: "Users",     icon: "fa-people-group", path: "/User" },
          { label: "Reports",   icon: "fa-chart-bar",   path: "/Report" },
          { label: "Tasks",     icon: "fa-tasks",       path: "/Task" },
          { label: "Setting",   icon: "fa-cog",         active: true },
        ].map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => item.path && navigate(item.path)}>
            <i className={`fa-solid ${item.icon}`}></i><div>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminSetting;
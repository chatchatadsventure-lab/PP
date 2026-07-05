import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import bgImage from "./Images/bg-oldie.jpg";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";

const API_URL = "https://se-project-oldiecare.onrender.com";

const Login = () => {
  const navigate = useNavigate();

  const [resetIdentifier, setResetIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/api/auth/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email, password }),
      });
      const data = await response.json();
      if (!response.ok) { alert(data.message); return; }
      localStorage.setItem("token", data.token);
      localStorage.setItem("admin", JSON.stringify(data.admin));
      const payload = JSON.parse(atob(data.token.split(".")[1]));
      if (payload.role !== "admin") { alert("Not admin role"); return; }
      navigate("/Dashboard");
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleResetPassword = async () => {
    if (!resetIdentifier || !newPassword) { alert("Please fill all fields"); return; }
    try {
      const response = await fetch(`${API_URL}/api/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: resetIdentifier.trim(), newPassword: newPassword.trim() }),
      });
      const data = await response.json();
      if (!response.ok) { alert(data.message || "Reset failed"); return; }
      alert("Password reset successfully ✅");
      setResetIdentifier("");
      setNewPassword("");
      setShowForgot(false);
    } catch (error) {
      console.error("Reset error:", error);
      alert("Server error");
    }
  };

  return (
    <div className="login-container">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

      {/* Left: Background Image */}
      <div
        className="login-image-section"
        style={{ backgroundImage: `url(${bgImage})` }}
      />

      {/* Right: Form Section */}
      <div className="login-form-section">

        <div className="logo-header">
          <div className="logo-badge">
            <img src={logoImg} alt="Logo" className="main-logo" />
            <h1 className="logo-text">OldieCare</h1>
          </div>
          <p className="sub-text">Company Dashboard</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <h2 className="form-title">Login</h2>

          <input
            type="email"
            placeholder="Email Address"
            className="form-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            className="form-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit" className="btn-login">
            Login
          </button>

          <span
            className="forgot-link"
            style={{ cursor: "pointer" }}
            onClick={() => setShowForgot(true)}
          >
            Forgot password?
          </span>
        </form>
      </div>

      {/* Forgot Password Popup */}
      {showForgot && (
        <div className="popup-overlay">
          <div className="popup-box">
            <h3>Reset Password</h3>

            <input
              type="text"
              placeholder="Email or Username"
              className="form-input"
              value={resetIdentifier}
              onChange={(e) => setResetIdentifier(e.target.value)}
            />

            <input
              type="password"
              placeholder="New Password"
              className="form-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <div className="popup-buttons">
              <button className="btn-confirm" onClick={handleResetPassword}>
                Confirm
              </button>
              <button className="btn-cancel" onClick={() => setShowForgot(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
import Dashboard from "./Coponent/Admin_dashboard";
import AdminUserChat from "./Coponent/Admin_User_Chat"; 
import AdminUserMain from "./Coponent/Admin_User_Main";
import AdminTaskMain from "./Coponent/AdminTask";
import Login from "./Coponent/AdminLogin";
import AdminSetting from "./Coponent/AdminSetting";
import AdminReportsEstimate from "./Coponent/AdminReportsEstimate";
import AdminReportsEstimateDetail from "./Coponent/AdminReportsEstimateDetail";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { NotificationProvider } from "./Coponent/NotificationContext"; // ← เพิ่มบรรทัดนี้

function App() {
  return (
    <div className="App">
      <NotificationProvider> {/* ← เพิ่มบรรทัดนี้ */}
        <Router>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/Dashboard" element={<Dashboard />} />  // ← แก้ตรงนี้
            <Route path="/User" element={<AdminUserMain />} />
            <Route path="/Report" element={<AdminReportsEstimate />} />
            <Route path="/Chat" element={<AdminUserChat />} />
            <Route path="/NurseDetail/:nurseId" element={<AdminReportsEstimateDetail />} />
            <Route path="/Task" element={<AdminTaskMain />} />
            <Route path="/Setting" element={<AdminSetting />} />

          </Routes>
        </Router>
      </NotificationProvider> {/* ← เพิ่มบรรทัดนี้ */}
    </div>
  );
}

export default App;
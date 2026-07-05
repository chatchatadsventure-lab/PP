import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import logoImg from "./Images/logo-oldie.png";
import "./Component.css";
import NotificationBell from "./NotificationBell";

const API_URL = "https://se-project-oldiecare.onrender.com";

// ── helper: แสดง "(required)" ต่อท้าย label ──
const Req = () => (
  <span style={{ color: "#ef4444", fontSize: 11, fontWeight: 500, marginLeft: 4 }}>(required)</span>
);

const AdminUserMain = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [error, setError] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [elderlyList, setElderlyList] = useState([]);
  const [adminData, setAdminData] = useState(null);
  const [elderlyPopup, setElderlyPopup] = useState(null); // nurseId ที่กด

  // ── validation error states ──
  const [formErrors, setFormErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});

  const initialFormState = {
    name: "", email: "", phone: "", role: "", password: "",
    specialization: "", yearsOfExperience: 0,
    education: { degree: "", major: "", university: "", graduationYear: "" },
    license: { number: "", expiryDate: "" },
    dateOfBirth: "", gender: "", weight: "", height: "",
    address: { street: "", district: "", province: "", postalCode: "" },
    medicalConditions: [], medications: [], foodAllergies: [], diseaseAllergies: [],
    assignedNurse: "", relationship: "child", relationshipDetail: "", emergencyContact: false, elderlyId: "",
  };

  const [formData, setFormData] = useState(initialFormState);
  const [previewImage, setPreviewImage] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [searchTerms, setSearchTerms] = useState({ nurse: "", relative: "", elderly: "" });

  const fetchUsers = async () => {
    try {
      const [nursesRes, relativesRes, elderlyRes] = await Promise.all([
        fetch(`${API_URL}/api/users/nurses`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/users/relatives`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/users/elderly`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const [nursesData, relativesData, elderlyData] = await Promise.all([
        nursesRes.ok ? nursesRes.json() : [],
        relativesRes.ok ? relativesRes.json() : [],
        elderlyRes.ok ? elderlyRes.json() : [],
      ]);
      const formatProfile = (data, roleName) =>
        (Array.isArray(data) ? data : []).map((item) => ({
          id: item._id, name: item.userId?.name || "No Name", role: roleName,
          image: item.userId?.profileImage || "", raw: item,
          skills: item.skills || [], medications: item.medications || [],
          medicalConditions: item.medicalConditions || [], foodAllergies: item.foodAllergies || [],
          diseaseAllergies: item.diseaseAllergies || [],
        }));
      setProfiles([...formatProfile(nursesData, "nurse"), ...formatProfile(relativesData, "relative"), ...formatProfile(elderlyData, "elderly")]);
    } catch (err) { console.error(err); }
  };

  const fetchAdmin = async () => {
    try {
      if (!token) return;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const res = await fetch(`${API_URL}/api/admins/${payload.userId}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) setAdminData(data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchAdmin();
    fetchUsers();
    const fetchElderly = async () => {
      const res = await fetch(`${API_URL}/api/users/elderly`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setElderlyList(await res.json());
    };
    fetchElderly();
  }, []);

  const handleSearchChange = (role, value) => setSearchTerms((prev) => ({ ...prev, [role]: value }));

  const handleEditClick = (user) => {
    setEditErrors({});
    setPreviewImage(null);
    setEditForm({
      ...user,
      elderlyId: user.raw?.elderlyId || "",
      relationship: user.raw?.relationship || "child",
      emergencyContact: user.raw?.emergencyContact || false,
      licenseDocuments: user.raw?.licenseImage?.map((url) => ({ documentUrl: url, isExisting: true })) || [],
      educationDocuments: user.raw?.certificateImages?.map((url) => ({ documentUrl: url, isExisting: true })) || [],
    });
    setIsEditModalOpen(true);
  };

  const validatePassword = (password) => {
    if (!password) return "Password is required";
    if (password.length < 8) return "Min 8 characters";
    if (!/[A-Z]/.test(password)) return "Must contain uppercase";
    if (!/[0-9]/.test(password)) return "Must contain number";
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return "Must contain special character";
    return null;
  };

  const createUserAPI = async (userData, role, fileInputs) => {
    const fd = new FormData();
    fd.append("name", userData.name || ""); fd.append("email", userData.email || "");
    fd.append("phone", userData.phone || ""); fd.append("password", userData.password || "");
    if (fileInputs?.profileImage instanceof File) fd.append("profileImage", fileInputs.profileImage);
    if (role === "nurse") {
      fd.append("specialization", userData.specialization || "-");
      fd.append("yearsOfExperience", Number(userData.yearsOfExperience) || 0);
      fd.append("education", JSON.stringify(userData.education || {}));
      fd.append("license", JSON.stringify(userData.license || {}));
      fd.append("skills", JSON.stringify(userData.skills || []));
      if (fileInputs?.licenseImage) fd.append("licenseImage", fileInputs.licenseImage);
      if (fileInputs?.certificateImages) fileInputs.certificateImages.forEach((f) => fd.append("certificateImages", f));
    } else if (role === "elderly") {
      fd.append("dateOfBirth", userData.dateOfBirth ? userData.dateOfBirth : new Date().toISOString());
      fd.append("age", userData.age !== "" ? Number(userData.age) : 0);
      fd.append("gender", userData.gender || "male");
      fd.append("weight", userData.weight !== "" ? Number(userData.weight) : 0);
      fd.append("height", userData.height !== "" ? Number(userData.height) : 0);
      fd.append("address", JSON.stringify(userData.address || {}));
      fd.append("medicalConditions", JSON.stringify(userData.medicalConditions || []));
      fd.append("medications", JSON.stringify(userData.medications || []));
      fd.append("foodAllergies", JSON.stringify(userData.foodAllergies || []));
      fd.append("diseaseAllergies", JSON.stringify(userData.diseaseAllergies || []));
      if (userData.assignedNurse) fd.append("assignedNurse", userData.assignedNurse);
    } else if (role === "relative") {
      fd.append("elderlyId", userData.elderlyId || "");
      fd.append("relationship", userData.relationship || "");
      fd.append("relationshipDetail", userData.relationshipDetail || "");
      fd.append("emergencyContact", String(userData.emergencyContact || false));
    }
    const response = await fetch(`${API_URL}/api/users/${role}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Create failed");
    return result;
  };

  const handleDelete = async (user) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    const roleMap = { nurse: "nurses", elderly: "elderly", relative: "relatives" };
    const url = `${API_URL}/api/users/${roleMap[user.role]}/${user.id}`;
    const res = await fetch(url, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!res.ok) { alert(data.message); return; }
    alert("Deleted successfully");
    fetchUsers();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreviewImage(URL.createObjectURL(file));
    if (isEditModalOpen) setEditForm((prev) => ({ ...prev, profileImageFile: file }));
    else setProfileImageFile(file);
  };

  const handleMultipleImages = (e, field) => {
    const files = Array.from(e.target.files);
    const newDocs = files.map((file) => ({
      documentUrl: URL.createObjectURL(file), file,
      uploadDate: new Date(),
      ...(field === "educationDocuments" ? { documentType: "degree" } : { licenseType: "nursing_license" }),
    }));
    if (isEditModalOpen) setEditForm((prev) => ({ ...prev, [field]: [...(prev[field] || []), ...newDocs] }));
    else setFormData((prev) => ({ ...prev, [field]: [...(prev[field] || []), ...newDocs] }));
  };

  const removeImage = async (field, index) => {
    const currentForm = isEditModalOpen ? editForm : formData;
    const setCurrentForm = isEditModalOpen ? setEditForm : setFormData;
    const image = currentForm[field]?.[index];
    if (!image) return;
    if (!image.isExisting) {
      setCurrentForm((prev) => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
      return;
    }
    try {
      const nurseId = currentForm.raw?._id;
      const urlMap = { licenseDocuments: `${API_URL}/api/users/nurses/${nurseId}/license-image/${index}`, educationDocuments: `${API_URL}/api/users/nurses/${nurseId}/certificate-image/${index}` };
      const url = urlMap[field];
      if (!url) return;
      const res = await fetch(url, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setCurrentForm((prev) => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
    } catch (err) { alert(err.message); }
  };

  const openModalWithRole = (selectedRole) => {
    setPreviewImage(null); setProfileImageFile(null);
    setFormErrors({});
    setFormData({ ...initialFormState, role: selectedRole });
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setFormErrors((prev) => ({ ...prev, [name.split(".")[0]]: "" }));
    if (name.includes(".")) {
      const parts = name.split(".");
      setFormData((prev) => {
        const newData = { ...prev };
        let current = newData;
        for (let i = 0; i < parts.length - 1; i++) {
          const key = parts[i];
          if (Array.isArray(current[key])) { current[key] = [...current[key]]; current[key][parts[i + 1]] = { ...current[key][parts[i + 1]] }; }
          else { current[key] = { ...current[key] }; }
          current = current[key];
        }
        current[parts[parts.length - 1]] = val;
        return newData;
      });
    } else { setFormData((prev) => ({ ...prev, [name]: val })); }
  };

  // ── Create: validate ──
  const handleCreate = async () => {
    const errors = {};
    if (!formData.name?.trim())  errors.name  = "Full Name is required";
    if (!formData.email?.trim()) errors.email = "Email is required";
    const pwErr = validatePassword(formData.password);
    if (pwErr) errors.password = pwErr;
    if (formData.role === "nurse") {
      if (!formData.specialization?.trim()) errors.specialization = "Specialization is required";
    }
    if (formData.role === "relative") {
      if (!formData.elderlyId) errors.elderlyId = "Please select an Elderly";
    }
    if (formData.role === "elderly") {
      if (!formData.dateOfBirth)              errors.dateOfBirth = "Date of Birth is required";
      if (!formData.age || formData.age <= 0) errors.age         = "Age is required";
      if (!formData.gender)                   errors.gender      = "Gender is required";
    }
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    try {
      await createUserAPI(formData, formData.role, {
        profileImage: profileImageFile,
        licenseImage: formData.licenseDocuments?.[0]?.file,
        certificateImages: formData.educationDocuments?.map((d) => d.file).filter(Boolean),
      });
      alert("User created successfully!");
      setIsModalOpen(false); fetchUsers();
    } catch (err) { setFormErrors({ api: err.message }); }
  };

  // ── Edit: validate ──
  const handleSaveUpdate = async () => {
    const errors = {};
    if (!editForm.name?.trim())  errors.name  = "Full Name is required";
    if (!editForm.email?.trim()) errors.email = "Email is required";
    if (editForm.role === "nurse") {
      if (!editForm.raw?.specialization?.trim()) errors.specialization = "Specialization is required";
    }
    if (editForm.role === "relative") {
      if (!editForm.elderlyId) errors.elderlyId = "Please select an Elderly";
    }
    if (editForm.role === "elderly") {
      if (!editForm.raw?.weight || editForm.raw?.weight <= 0) errors.weight = "Weight is required";
      if (!editForm.raw?.height || editForm.raw?.height <= 0) errors.height = "Height is required";
      if (!editForm.raw?.gender) errors.gender = "Gender is required";
    }
    if (Object.keys(errors).length > 0) { setEditErrors(errors); return; }
    setEditErrors({});
    try {
      const fd = new FormData();
      if (editForm.profileImageFile instanceof File) fd.append("profileImage", editForm.profileImageFile);
      fd.append("name", editForm.name.trim());
      fd.append("email", editForm.email.trim());
      fd.append("phone", editForm.phone || "");
      fd.append("address", JSON.stringify(editForm.address || {}));
      if (editForm.role === "nurse") {
        fd.append("specialization", editForm.raw?.specialization || "");
        fd.append("education", JSON.stringify(editForm.raw?.education || {}));
        fd.append("license", JSON.stringify(editForm.raw?.license || {}));
        fd.append("skills", JSON.stringify(editForm.raw?.skills || []));
        fd.append("yearsOfExperience", Number(editForm.raw?.yearsOfExperience || 0));
        editForm.licenseDocuments?.forEach((doc) => { if (doc.file) fd.append("licenseImage", doc.file); });
        editForm.educationDocuments?.forEach((doc) => { if (doc.file) fd.append("certificateImages", doc.file); });
      } else if (editForm.role === "elderly") {
        fd.append("dateOfBirth", editForm.raw?.dateOfBirth || "");
        fd.append("age", Number(editForm.raw?.age || 0));
        fd.append("gender", editForm.raw?.gender || "male");
        fd.append("weight", Number(editForm.raw?.weight || 0));
        fd.append("height", Number(editForm.raw?.height || 0));
        fd.append("medicalConditions", JSON.stringify(editForm.raw?.medicalConditions || []));
        fd.append("foodAllergies", JSON.stringify(editForm.foodAllergies || []));
        fd.append("diseaseAllergies", JSON.stringify(editForm.diseaseAllergies || []));
        fd.append("medications", JSON.stringify(editForm.raw?.medications || []));
      } else if (editForm.role === "relative") {
        fd.append("relationship", editForm.relationship);
        fd.append("relationshipDetail", editForm.relationshipDetail || "");
        fd.append("elderlyId", editForm.elderlyId);
        fd.append("emergencyContact", editForm.emergencyContact);
      }
      const rolePath = editForm.role === "nurse" ? "nurses" : editForm.role === "relative" ? "relatives" : "elderly";
      const res = await fetch(`${API_URL}/api/users/${rolePath}/${editForm.id}`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: fd,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Update failed");
      alert("Updated successfully!");
      setIsEditModalOpen(false); setEditForm(null); fetchUsers();
    } catch (err) { setEditErrors({ api: err.message }); }
  };

  const handleRemoveElderly = async (elderlyId) => {
    if (!window.confirm("Remove this elderly from this nurse?")) return;
    const res = await fetch(`${API_URL}/api/elderly/deselect-nurse`, {
      method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ elderlyId }),
    });
    const data = await res.json();
    if (!res.ok) { alert(data.message); return; }
    setElderlyList((prev) => prev.map((e) => e._id === elderlyId ? { ...e, assignedNurse: null } : e));
  };

  const ErrMsg = ({ msg }) =>
    msg ? <span style={{ color: "#ef4444", fontSize: 11, marginTop: 3, display: "block" }}>{msg}</span> : null;

  const errBorder = (key, errors) =>
    errors[key] ? { borderColor: "#ef4444" } : {};

  const ImageUploadGrid = ({ field }) => {
    const docs = isEditModalOpen ? editForm?.[field] : formData?.[field];
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {docs?.map((img, idx) => (
          <div key={idx} style={{ position: "relative", width: 68, height: 68 }}>
            <img src={img.documentUrl} alt="doc" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }} />
            <button onClick={() => removeImage(field, idx)}
              style={{ position: "absolute", top: -4, right: -4, background: "var(--rose)", color: "#fff", border: "none", borderRadius: "50%", width: 20, height: 20, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
          </div>
        ))}
        <label style={{ width: 68, height: 68, border: "2px dashed var(--border-2)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", borderRadius: 8, color: "var(--text-muted)", transition: "all 0.15s" }}
          onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--primary)"}
          onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border-2)"}>
          <i className="fa-solid fa-plus"></i>
          <input type="file" hidden multiple accept="image/*" onChange={(e) => handleMultipleImages(e, field)} />
        </label>
      </div>
    );
  };

  // ── helper: get assigned elderly for a nurseId ──
  const getAssignedElderly = (nurseId) =>
    elderlyList.filter(
      (e) => String(typeof e.assignedNurse === "string" ? e.assignedNurse : e.assignedNurse?._id) === String(nurseId)
    );

  return (
    <div className="admin-user-wrapper">
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Nunito:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />

      {/* Top Bar */}
      <div className="topbar">
        <div className="topbar-left">
          <div className="logo-box"><img src={logoImg} alt="logo" style={{ width: "100%", height: "100%", borderRadius: "12px", objectFit: "cover" }} /></div>
          <div>Admin Users</div>
        </div>
        <div className="topbar-right">
          {/* <NotificationBell />*/}
          <div className="profile-img" style={{ backgroundImage: `url(${adminData?.profileImage || "https://i.pravatar.cc/150"})` }} />
          <div className="profile-info"><div className="name">{adminData?.username || "Loading..."}</div><div className="role">Administrator</div></div>
        </div>
      </div>

      <div className="container">
        {/* Sidebar */}
        <div className="sidebar">
          {[
            { label: "Dashboard", icon: "fa-chart-line", path: "/Dashboard" },
            { label: "Users",     icon: "fa-people-group", active: true },
            { label: "Reports",   icon: "fa-chart-bar",  path: "/Report" },
            { label: "Tasks",     icon: "fa-tasks",      path: "/Task" },
            { label: "Setting",   icon: "fa-cog",        path: "/Setting" },
          ].map((item) => (
            <div key={item.label}
              className={`menu-item${item.active ? " active" : ""}`}
              onClick={() => item.path && navigate(item.path)}
              style={{ cursor: item.path ? "pointer" : "default" }}>
              <span className="menu-icon"><i className={`fa-solid ${item.icon}`}></i></span>{item.label}
            </div>
          ))}
        </div>

        <div className="content">
          <div className="user-boxes">
            {[
              { title: "Nurses", role: "nurse", icon: "fa-user-nurse", color: "#10b981", bg: "var(--emerald-light)" },
              { title: "Relatives", role: "relative", icon: "fa-heart", color: "#f59e0b", bg: "var(--amber-light)" },
              { title: "Elderly", role: "elderly", icon: "fa-person-cane", color: "#4f7eff", bg: "var(--primary-light)" },
            ].map((card) => (
              <div className="user-card" key={card.role}>
                <div className="user-card-header">
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: card.bg, display: "flex", alignItems: "center", justifyContent: "center", color: card.color, fontSize: 14 }}>
                      <i className={`fa-solid ${card.icon}`}></i>
                    </div>
                    <h3>{card.title}</h3>
                  </div>
                  <button className="btn plus" onClick={() => openModalWithRole(card.role)}>+</button>
                </div>

                <div style={{ position: "relative" }}>
                  <i className="fa-solid fa-magnifying-glass" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: 12, zIndex: 1 }}></i>
                  <input type="text" placeholder={`Search ${card.title.toLowerCase()}...`} className="search-input"
                    style={{ paddingLeft: 32 }}
                    value={searchTerms[card.role]} onChange={(e) => handleSearchChange(card.role, e.target.value)} />
                </div>

                <div className="created-profiles-list">
                  {profiles.filter((p) => p.role === card.role && p.name.toLowerCase().includes(searchTerms[card.role].toLowerCase())).map((user) => (
                    <div key={user.id} className="user-profile-row">
                      <div className="mini-avatar" style={{ backgroundImage: `url(${user.image || "https://via.placeholder.com/150"})`, backgroundSize: "cover", backgroundPosition: "center" }}></div>
                      <div className="user-info-text">
                        <span className="u-name">{user.name}</span>
                        <span className="u-role">{card.role}</span>
                      </div>
                      <div style={{ display: "flex", gap: 4, marginLeft: "auto" }}>

                        {/* ── Elderly Under Care icon (nurse only) ── */}
                        {user.role === "nurse" && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setElderlyPopup(user.raw?._id); }}
                            title="Elderly under care"
                            style={{
                              background: "#fef9c3", color: "#ca8a04",
                              border: "1px solid #fde68a", borderRadius: 8,
                              width: 32, height: 32, cursor: "pointer",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 13, flexShrink: 0,
                              position: "relative",
                            }}
                          >
                            <i className="fa-solid fa-person-cane"></i>
                            {/* badge จำนวน elderly */}
                            {(() => {
                              const count = getAssignedElderly(user.raw?._id).length;
                              return count > 0 ? (
                                <span style={{
                                  position: "absolute", top: -5, right: -5,
                                  background: "#ca8a04", color: "#fff",
                                  borderRadius: "50%", width: 16, height: 16,
                                  fontSize: 9, fontWeight: 700,
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  border: "1.5px solid #fff",
                                }}>{count}</span>
                              ) : null;
                            })()}
                          </button>
                        )}

                        <button className="btn-edit-icon" onClick={(e) => { e.stopPropagation(); handleEditClick(user); }} title="Edit">
                          <i className="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button className="btn-delete-item" onClick={(e) => { e.stopPropagation(); handleDelete(user); }}>
                          <i className="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                  {profiles.filter((p) => p.role === card.role).length === 0 && (
                    <div style={{ textAlign: "center", padding: "20px 0", color: "var(--text-muted)", fontSize: 13 }}>
                      <i className="fa-solid fa-user-slash" style={{ fontSize: 24, marginBottom: 6, opacity: 0.4 }}></i><br />No {card.title.toLowerCase()} yet
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ==================== ELDERLY UNDER CARE POPUP ==================== */}
      {elderlyPopup && (
        <div className="modal-overlay" onClick={() => setElderlyPopup(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  width: 30, height: 30, borderRadius: 8,
                  background: "#fef9c3", color: "#ca8a04",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14,
                }}>
                  <i className="fa-solid fa-person-cane"></i>
                </span>
                Elderly Under Care
              </h2>
              <button className="close-x" onClick={() => setElderlyPopup(null)}>&times;</button>
            </div>
            <div className="modal-body scrollable-modal" style={{ maxHeight: "55vh" }}>
              {(() => {
                const assigned = getAssignedElderly(elderlyPopup);
                return assigned.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "36px 0", color: "var(--text-muted)" }}>
                    <i className="fa-solid fa-person-cane" style={{ fontSize: 36, opacity: 0.25, marginBottom: 10, display: "block" }}></i>
                    <p style={{ fontSize: 13 }}>No elderly assigned to this nurse</p>
                  </div>
                ) : assigned.map((e) => (
                  <div key={e._id} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "10px 14px", background: "var(--surface-2)", borderRadius: 10,
                    border: "1px solid var(--border)", marginBottom: 8,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
                        backgroundImage: `url(${e.userId?.profileImage || "https://via.placeholder.com/42"})`,
                        backgroundSize: "cover", backgroundPosition: "center",
                        border: "2px solid #fde68a",
                      }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{e.userId?.name || e.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                          {e.room ? `Room: ${e.room}` : "No room assigned"}
                        </div>
                      </div>
                    </div>
                    <button
                      style={{
                        background: "var(--rose-light)", color: "var(--rose)",
                        border: "1px solid #fecdd3", padding: "5px 14px",
                        borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}
                      onClick={() => handleRemoveElderly(e._id)}
                    >
                      Remove
                    </button>
                  </div>
                ));
              })()}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setElderlyPopup(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CREATE MODAL ==================== */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Create New {formData.role.charAt(0).toUpperCase() + formData.role.slice(1)}</h2>
              <button className="close-x" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body scrollable-modal">
              {/* Avatar */}
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--bg-2)", margin: "0 auto", backgroundImage: `url(${previewImage})`, backgroundSize: "cover", border: "3px solid var(--primary-light)", position: "relative", boxShadow: "0 0 0 4px var(--primary-glow)" }}>
                  <label htmlFor="imgInput" style={{ position: "absolute", bottom: 0, right: 0, background: "var(--primary)", color: "#fff", borderRadius: "50%", padding: 5, cursor: "pointer", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid white" }}>
                    <i className="fa-solid fa-camera" style={{ fontSize: 11 }}></i>
                  </label>
                  <input id="imgInput" type="file" hidden onChange={handleImageChange} />
                </div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>Profile Photo</p>
              </div>

              <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label>Full Name <Req /></label>
                  <input name="name" value={formData.name} onChange={handleInputChange} style={errBorder("name", formErrors)} />
                  <ErrMsg msg={formErrors.name} />
                </div>
                <div className="form-group">
                  <label>Email <Req /></label>
                  <input type="email" name="email" value={formData.email} onChange={handleInputChange} style={errBorder("email", formErrors)} />
                  <ErrMsg msg={formErrors.email} />
                </div>
                <div className="form-group">
                  <label>Phone <Req /></label>
                  <input name="phone" value={formData.phone} onChange={handleInputChange} />
                </div>
                <div className="form-group">
                  <label>Password <Req /></label>
                  <input type="password" name="password" value={formData.password} onChange={handleInputChange} style={errBorder("password", formErrors)} />
                  <ErrMsg msg={formErrors.password} />
                </div>
              </div>

              <hr style={{ margin: "18px 0", border: "none", borderTop: "1px solid var(--border)" }} />

              {/* ── NURSE fields ── */}
              {formData.role === "nurse" && (
                <>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="form-group">
                      <label>Specialization <Req /></label>
                      <input name="specialization" value={formData.specialization} onChange={handleInputChange} style={errBorder("specialization", formErrors)} />
                      <ErrMsg msg={formErrors.specialization} />
                    </div>
                    <div className="form-group"><label>Years of Experience</label><input type="number" name="yearsOfExperience" value={formData.yearsOfExperience} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Degree</label><input name="education.degree" onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Major</label><input name="education.major" onChange={handleInputChange} /></div>
                    <div className="form-group"><label>University</label><input name="education.university" onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Graduation Year</label><input type="number" name="education.graduationYear" onChange={handleInputChange} /></div>
                    <div className="form-group"><label>License Number</label><input name="license.number" onChange={handleInputChange} /></div>
                    <div className="form-group"><label>License Expiry</label><input type="date" name="license.expiryDate" onChange={handleInputChange} /></div>
                  </div>
                  <div className="section-title"><i className="fa-solid fa-file-certificate"></i> Education Documents</div>
                  <ImageUploadGrid field="educationDocuments" />
                  <div className="section-title" style={{ marginTop: 14 }}><i className="fa-solid fa-id-card"></i> License Documents</div>
                  <ImageUploadGrid field="licenseDocuments" />
                </>
              )}

              {/* ── RELATIVE fields ── */}
              {formData.role === "relative" && (
                <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group" style={{ gridColumn: "span 2" }}>
                    <label>Select Elderly <Req /></label>
                    <select name="elderlyId" value={formData.elderlyId || ""} onChange={handleInputChange} style={errBorder("elderlyId", formErrors)}>
                      <option value="">— Select Elderly —</option>
                      {profiles.filter((p) => p.role === "elderly").map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                    <ErrMsg msg={formErrors.elderlyId} />
                  </div>
                  <div className="form-group"><label>Relationship</label>
                    <select name="relationship" value={formData.relationship} onChange={handleInputChange}>
                      <option value="child">Child</option><option value="spouse">Spouse</option>
                      <option value="sibling">Sibling</option><option value="parent">Parent</option>
                      <option value="grandchild">Grandchild</option><option value="other">Other</option>
                    </select>
                  </div>
                  {formData.relationship === "other" && (
                    <div className="form-group"><label>Detail</label><input name="relationshipDetail" value={formData.relationshipDetail} onChange={handleInputChange} /></div>
                  )}
                  <div className="form-group" style={{ gridColumn: "span 2", flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <input type="checkbox" name="emergencyContact" checked={formData.emergencyContact} id="emergencyCheck"
                      onChange={(e) => handleInputChange({ target: { name: "emergencyContact", value: e.target.checked } })} />
                    <label htmlFor="emergencyCheck" style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", cursor: "pointer" }}>Emergency Contact</label>
                  </div>
                </div>
              )}

              {/* ── ELDERLY fields ── */}
              {formData.role === "elderly" && (
                <>
                  <div className="section-title"><i className="fa-solid fa-house-user"></i> Basic Info & Address</div>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="form-group">
                      <label>Date of Birth <Req /></label>
                      <input type="date" name="dateOfBirth" value={formData.dateOfBirth || ""} onChange={handleInputChange} style={errBorder("dateOfBirth", formErrors)} />
                      <ErrMsg msg={formErrors.dateOfBirth} />
                    </div>
                    <div className="form-group">
                      <label>Age <Req /></label>
                      <input type="number" name="age" value={formData.age || ""} onChange={handleInputChange} style={errBorder("age", formErrors)} />
                      <ErrMsg msg={formErrors.age} />
                    </div>
                    <div className="form-group" style={{ gridColumn: "span 2" }}>
                      <label>Gender <Req /></label>
                      <select name="gender" value={formData.gender || ""} onChange={handleInputChange} style={errBorder("gender", formErrors)}>
                        <option value="">— Select Gender —</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <ErrMsg msg={formErrors.gender} />
                    </div>
                    <div className="form-group"><label>Weight (kg)</label><input type="number" name="weight" value={formData.weight || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Height (cm)</label><input type="number" name="height" value={formData.height || ""} onChange={handleInputChange} /></div>
                    <div className="form-group" style={{ gridColumn: "span 2" }}><label>Street Address</label><input name="address.street" value={formData.address?.street || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>District</label><input name="address.district" value={formData.address?.district || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Province</label><input name="address.province" value={formData.address?.province || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Postal Code</label><input name="address.postalCode" value={formData.address?.postalCode || ""} onChange={handleInputChange} /></div>
                  </div>
                  <div className="section-title" style={{ color: "var(--emerald)" }}><i className="fa-solid fa-pills"></i> Medications</div>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, background: "#f0fdf4", padding: 14, borderRadius: 10 }}>
                    <div className="form-group" style={{ gridColumn: "span 2" }}><label>Medication Name</label><input name="medications.0.name" value={formData.medications?.[0]?.name || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Dosage Amount</label><input type="number" name="medications.0.dosage.amount" value={formData.medications?.[0]?.dosage?.amount || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Unit</label><input name="medications.0.dosage.unit" value={formData.medications?.[0]?.dosage?.unit || ""} onChange={handleInputChange} /></div>
                    <div className="form-group" style={{ gridColumn: "span 2" }}><label>Frequency</label>
                      <select name="medications.0.frequency" value={formData.medications?.[0]?.frequency || ""} onChange={handleInputChange}>
                        <option value="">— Select —</option><option value="once daily">Once daily</option><option value="twice daily">Twice daily</option><option value="as needed">As needed</option>
                      </select>
                    </div>
                  </div>
                  <div className="section-title" style={{ color: "var(--rose)" }}><i className="fa-solid fa-hand-dots"></i> Disease Allergies</div>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, background: "#fef2f2", padding: 14, borderRadius: 10 }}>
                    <div className="form-group" style={{ gridColumn: "span 2" }}><label>Allergen</label><input name="diseaseAllergies.0.allergen" value={formData.diseaseAllergies?.[0]?.allergen || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Reaction</label><input name="diseaseAllergies.0.reaction" value={formData.diseaseAllergies?.[0]?.reaction || ""} onChange={handleInputChange} /></div>
                    <div className="form-group"><label>Severity</label>
                      <select name="diseaseAllergies.0.severity" value={formData.diseaseAllergies?.[0]?.severity || "mild"} onChange={handleInputChange}>
                        <option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {formErrors.api && <p style={{ color: "#ef4444", fontSize: 12, marginTop: 10 }}>{formErrors.api}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn-create" onClick={handleCreate}>Create User</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT MODAL ==================== */}
      {isEditModalOpen && editForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Edit {editForm.role.charAt(0).toUpperCase() + editForm.role.slice(1)}</h2>
              <button className="close-x" onClick={() => setIsEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body scrollable-modal">
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--bg-2)", margin: "0 auto", backgroundImage: `url(${previewImage || editForm.raw?.userId?.profileImage || "https://via.placeholder.com/80"})`, backgroundSize: "cover", border: "3px solid var(--primary-light)", position: "relative", boxShadow: "0 0 0 4px var(--primary-glow)" }}>
                  <label htmlFor="editImgInput" style={{ position: "absolute", bottom: 0, right: 0, background: "var(--primary)", color: "#fff", borderRadius: "50%", padding: 5, cursor: "pointer", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid white" }}>
                    <i className="fa-solid fa-camera" style={{ fontSize: 11 }}></i>
                  </label>
                  <input id="editImgInput" type="file" hidden onChange={handleImageChange} />
                </div>
              </div>

              <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="form-group">
                  <label>Full Name <Req /></label>
                  <input value={editForm.name} onChange={(e) => { setEditErrors((p) => ({ ...p, name: "" })); setEditForm({ ...editForm, name: e.target.value }); }} style={errBorder("name", editErrors)} />
                  <ErrMsg msg={editErrors.name} />
                </div>
                <div className="form-group">
                  <label>Email <Req /></label>
                  <input type="email" value={editForm.email} onChange={(e) => { setEditErrors((p) => ({ ...p, email: "" })); setEditForm({ ...editForm, email: e.target.value }); }} style={errBorder("email", editErrors)} />
                  <ErrMsg msg={editErrors.email} />
                </div>
                <div className="form-group">
                  <label>Phone <Req /></label>
                  <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>New Password (optional)</label>
                  <input type="password" placeholder="••••••••" onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
                </div>
              </div>
              <hr style={{ margin: "18px 0", border: "none", borderTop: "1px solid var(--border)" }} />

              {/* ── NURSE edit fields ── */}
              {editForm.role === "nurse" && (
                <>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="form-group">
                      <label>Specialization <Req /></label>
                      <input value={editForm.raw?.specialization || ""} onChange={(e) => { setEditErrors((p) => ({ ...p, specialization: "" })); setEditForm({ ...editForm, raw: { ...editForm.raw, specialization: e.target.value } }); }} style={errBorder("specialization", editErrors)} />
                      <ErrMsg msg={editErrors.specialization} />
                    </div>
                    <div className="form-group"><label>Years of Experience</label><input type="number" value={editForm.raw?.yearsOfExperience || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, yearsOfExperience: e.target.value } })} /></div>
                    <div className="form-group"><label>Degree</label><input value={editForm.raw?.education?.degree || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, education: { ...editForm.raw.education, degree: e.target.value } } })} /></div>
                    <div className="form-group"><label>Major</label><input value={editForm.raw?.education?.major || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, education: { ...editForm.raw.education, major: e.target.value } } })} /></div>
                    <div className="form-group"><label>University</label><input value={editForm.raw?.education?.university || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, education: { ...editForm.raw.education, university: e.target.value } } })} /></div>
                    <div className="form-group"><label>Graduation Year</label><input type="number" value={editForm.raw?.education?.graduationYear || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, education: { ...editForm.raw.education, graduationYear: e.target.value } } })} /></div>
                    <div className="form-group"><label>License Number</label><input value={editForm.raw?.license?.number || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, license: { ...editForm.raw.license, number: e.target.value } } })} /></div>
                    <div className="form-group"><label>License Expiry</label><input type="date" value={editForm.raw?.license?.expiryDate?.split("T")[0] || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, license: { ...editForm.raw.license, expiryDate: e.target.value } } })} /></div>
                  </div>
                  <hr style={{ margin: "16px 0", border: "none", borderTop: "1px solid var(--border)" }} />
                  <div className="section-title"><i className="fa-solid fa-person-cane"></i> Elderly Under Care</div>
                  {(() => {
                    const nurseId = editForm?.raw?._id;
                    const assigned = getAssignedElderly(nurseId);
                    return assigned.length === 0 ? <p style={{ color: "var(--text-muted)", fontSize: 13 }}>No elderly assigned</p> :
                      assigned.map((e) => (
                        <div key={e._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "var(--surface-2)", borderRadius: 10, border: "1px solid var(--border)", marginBottom: 8 }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{e.userId?.name || e.name}</div>
                            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Room: {e.room}</div>
                          </div>
                          <button style={{ background: "var(--rose-light)", color: "var(--rose)", border: "1px solid #fecdd3", padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }} onClick={() => handleRemoveElderly(e._id)}>Remove</button>
                        </div>
                      ));
                  })()}
                  <div className="section-title" style={{ marginTop: 14 }}><i className="fa-solid fa-file-certificate"></i> Education Documents</div>
                  <ImageUploadGrid field="educationDocuments" />
                  <div className="section-title" style={{ marginTop: 14 }}><i className="fa-solid fa-id-card"></i> License Documents</div>
                  <ImageUploadGrid field="licenseDocuments" />
                </>
              )}

              {/* ── RELATIVE edit fields ── */}
              {editForm.role === "relative" && (
                <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="form-group" style={{ gridColumn: "span 2" }}>
                    <label>Select Elderly <Req /></label>
                    <select value={editForm.elderlyId || ""} onChange={(e) => { setEditErrors((p) => ({ ...p, elderlyId: "" })); setEditForm({ ...editForm, elderlyId: e.target.value }); }} style={errBorder("elderlyId", editErrors)}>
                      <option value="">— Select Elderly —</option>
                      {profiles.filter((p) => p.role === "elderly").map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                    <ErrMsg msg={editErrors.elderlyId} />
                  </div>
                  <div className="form-group">
                    <label>Relationship</label>
                    <select value={editForm.relationship || "child"} onChange={(e) => setEditForm({ ...editForm, relationship: e.target.value })}>
                      <option value="child">Child</option><option value="spouse">Spouse</option>
                      <option value="sibling">Sibling</option><option value="parent">Parent</option>
                      <option value="grandchild">Grandchild</option><option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: "span 2", flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <input type="checkbox" checked={editForm.emergencyContact} onChange={(e) => setEditForm({ ...editForm, emergencyContact: e.target.checked })} id="editEmergencyCheck" />
                    <label htmlFor="editEmergencyCheck" style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", cursor: "pointer" }}>Emergency Contact</label>
                  </div>
                </div>
              )}

              {/* ── ELDERLY edit fields ── */}
              {editForm.role === "elderly" && (
                <>
                  <div className="section-title"><i className="fa-solid fa-house-user"></i> Basic Info & Address</div>
                  <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div className="form-group">
                      <label>Date of Birth</label>
                      <input type="date" value={editForm.raw?.dateOfBirth?.split("T")[0] || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, dateOfBirth: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label>Gender <Req /></label>
                      <select
                        value={editForm.raw?.gender || ""}
                        onChange={(e) => { setEditErrors((p) => ({ ...p, gender: "" })); setEditForm({ ...editForm, raw: { ...editForm.raw, gender: e.target.value } }); }}
                        style={errBorder("gender", editErrors)}
                      >
                        <option value="">— Select Gender —</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <ErrMsg msg={editErrors.gender} />
                    </div>
                    <div className="form-group">
                      <label>Weight (kg) <Req /></label>
                      <input type="number" value={editForm.raw?.weight || ""} onChange={(e) => { setEditErrors((p) => ({ ...p, weight: "" })); setEditForm({ ...editForm, raw: { ...editForm.raw, weight: e.target.value } }); }} style={errBorder("weight", editErrors)} />
                      <ErrMsg msg={editErrors.weight} />
                    </div>
                    <div className="form-group">
                      <label>Height (cm) <Req /></label>
                      <input type="number" value={editForm.raw?.height || ""} onChange={(e) => { setEditErrors((p) => ({ ...p, height: "" })); setEditForm({ ...editForm, raw: { ...editForm.raw, height: e.target.value } }); }} style={errBorder("height", editErrors)} />
                      <ErrMsg msg={editErrors.height} />
                    </div>
                    <div className="form-group"><label>Postal Code</label><input value={editForm.raw?.address?.postalCode || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, address: { ...editForm.raw.address, postalCode: e.target.value } } })} /></div>
                    <div className="form-group" style={{ gridColumn: "span 2" }}><label>Street</label><input value={editForm.raw?.address?.street || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, address: { ...editForm.raw.address, street: e.target.value } } })} /></div>
                    <div className="form-group"><label>District</label><input value={editForm.raw?.address?.district || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, address: { ...editForm.raw.address, district: e.target.value } } })} /></div>
                    <div className="form-group"><label>Province</label><input value={editForm.raw?.address?.province || ""} onChange={(e) => setEditForm({ ...editForm, raw: { ...editForm.raw, address: { ...editForm.raw.address, province: e.target.value } } })} /></div>
                  </div>
                </>
              )}

              {editErrors.api && <p style={{ color: "#ef4444", fontSize: 12, marginTop: 10 }}>{editErrors.api}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
              <button className="btn-create" onClick={handleSaveUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      <div className="bottombar">
        {[
          { label: "Dashboard", icon: "fa-chart-line", path: "/Dashboard" },
          { label: "Users",     icon: "fa-people-group", active: true },
          { label: "Reports",   icon: "fa-chart-bar",  path: "/Report" },
          { label: "Tasks",     icon: "fa-tasks",      path: "/Task" },
          { label: "Setting",   icon: "fa-cog",        path: "/Setting" },
        ].map((item) => (
          <div key={item.label} className={`bottom-item${item.active ? " active" : ""}`} onClick={() => item.path && navigate(item.path)}>
            <i className={`fa-solid ${item.icon}`}></i>
            <div>{item.label}</div>
          </div>
        ))}
      </div>

      <Link to="/chat" className="chat-widget" style={{ textDecoration: "none" }}>
        <div className="chat-icon"><i className="fa-solid fa-comment-dots"></i></div>
      </Link>
    </div>
  );
};

export default AdminUserMain;
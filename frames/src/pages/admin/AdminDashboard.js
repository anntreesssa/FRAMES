import React, { useState, useEffect } from 'react';
// Imports update
import {
  Home,
  Users,
  Building2,
  FileText,
  LogOut,
  ChevronDown,
  ChevronRight,
  Plus,
  Edit,
  Trash,
  Search,
  BookOpen,
  Award,
  Layers,
  Eye,
  Lock,
  Bell,
  Download,
  Clock,
  ArrowLeft,
  Check,
  X,
  XCircle,
  RotateCcw,
  PieChart
} from 'lucide-react';
import './AdminDashboard.css';
import AdminReport from './AdminReport';
import { QRCodeSVG } from 'qrcode.react';

// --- Helper Components defined before use ---

const MenuItem = ({ item, activeView, expandedMenus, onClick, depth }) => {
  const hasSubmenu = item.subItems && item.subItems.length > 0;
  const isExpanded = expandedMenus[item.id];
  const isActive = activeView === item.id;

  // Indentation based on depth
  const paddingLeft = 15 + (depth * 15);

  return (
    <div>
      <div
        className={`nav-item ${isActive ? 'active' : ''}`}
        onClick={() => onClick(item.id, hasSubmenu)}
        style={{ paddingLeft }}
      >
        <div className="nav-item-content">
          {item.icon}
          <span>{item.label}</span>
        </div>
        {hasSubmenu && (
          isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
        )}
      </div>

      {hasSubmenu && isExpanded && (
        <div className="submenu-container">
          {item.subItems.map(subItem => (
            <MenuItem
              key={subItem.id}
              item={subItem}
              activeView={activeView}
              expandedMenus={expandedMenus}
              onClick={onClick}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const DashboardOverview = () => {
  const [stats, setStats] = useState({
    departments: 0,
    faculty: 0,
    publications: 0,
    activities: 0,
    patents: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/admin/stats");
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div>
      <div className="content-header">
        <h1 className="page-title">Dashboard Overview</h1>
      </div>
      {loading ? (
        <p>Loading stats...</p>
      ) : (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '20px' }}>
            <StatCard title="Total Departments" value={stats.departments} icon={<Building2 size={24} color="#facc15" />} />
            <StatCard title="Total Faculty" value={stats.faculty} icon={<Users size={24} color="#facc15" />} />
            <StatCard title="Total Publications" value={stats.publications} icon={<BookOpen size={24} color="#facc15" />} />
            <StatCard title="Total Activities" value={stats.activities} icon={<FileText size={24} color="#facc15" />} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
            <div style={{}}>
              <StatCard title="Total Patents" value={stats.patents} icon={<Award size={24} color="#facc15" />} />
            </div>
            {/* Empty placeholders to keep grid aligned if using auto-fit */}
            <div style={{ visibility: 'hidden' }}></div>
            <div style={{ visibility: 'hidden' }}></div>
            <div style={{ visibility: 'hidden' }}></div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon }) => (
  <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
    <div>
      <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{title}</p>
      <h3 style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#111827' }}>{value}</h3>
    </div>
    <div style={{ padding: '12px', background: '#0b1c2d', borderRadius: '12px' }}>
      {icon}
    </div>
  </div>
);

const DepartmentsView = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("All Statuses");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" or "edit"
  const [currentDeptId, setCurrentDeptId] = useState(null);
  const [deptName, setDeptName] = useState("");

  // Fetch departments on mount
  React.useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      // Use admin endpoint to get ALL departments (including inactive)
      const response = await fetch("http://localhost:5000/api/admin/departments");
      if (response.ok) {
        const data = await response.json();
        setDepartments(data);
      } else {
        console.error("Failed to fetch departments");
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode("add");
    setDeptName("");
    setCurrentDeptId(null);
    setShowModal(true);
  };

  const openEditModal = (dept) => {
    setModalMode("edit");
    setDeptName(dept.dept_name);
    setCurrentDeptId(dept.dept_id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setDeptName("");
    setCurrentDeptId(null);
  };

  const handleSave = async () => {
    if (!deptName.trim()) return;

    // Case-insensitive duplicate check
    const trimmed = deptName.trim().toLowerCase();
    const duplicate = departments.find(dept => {
      const isSameName = dept.dept_name.toLowerCase() === trimmed;
      const isSelf = modalMode === "edit" && dept.dept_id === currentDeptId;
      return isSameName && !isSelf;
    });

    if (duplicate) {
      alert(`A department named "${duplicate.dept_name}" already exists. Please use a different name.`);
      return;
    }

    try {
      let url = "http://localhost:5000/api/departments";
      let method = "POST";

      if (modalMode === "edit") {
        url = `http://localhost:5000/api/departments/${currentDeptId}`;
        method = "PUT";
      }

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dept_name: deptName }),
      });

      if (response.ok) {
        closeModal();
        fetchDepartments(); // Refresh list
      } else {
        let errMessage = "Failed to save department";
        try {
          const err = await response.json();
          errMessage = err.message || errMessage;
        } catch (e) { }
        alert(errMessage);
      }
    } catch (error) {
      console.error("Error saving department:", error);
    }
  };

  const handleToggleStatus = async (dept) => {
    setTogglingId(dept.dept_id);
    try {
      const response = await fetch(`http://localhost:5000/api/departments/${dept.dept_id}/toggle-status`, {
        method: "PATCH",
      });
      if (response.ok) {
        fetchDepartments();
      } else {
        const err = await response.json();
        alert(err.message || "Failed to update department status");
      }
    } catch (error) {
      console.error("Error toggling department status:", error);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredDepartments = departments.filter(dept => {
    const term = searchQuery.toLowerCase();
    const nameStr = (dept.dept_name || "").toLowerCase();
    const matchesSearch = nameStr.includes(term);
    const isActive = dept.is_active !== false;
    const matchesStatus = selectedStatusFilter === "All Statuses" ||
      (selectedStatusFilter === "Active" && isActive) ||
      (selectedStatusFilter === "Inactive" && !isActive);

    return matchesSearch && matchesStatus;
  });

  return (
    <div>
      <div className="content-header">
        <h1 className="page-title">Manage Departments</h1>
        <button
          className="btn btn-primary"
          onClick={openAddModal}
        >
          <Plus size={18} /> Add Department
        </button>
      </div>

      <div className="card" style={{ padding: '15px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <div style={{ position: 'relative', flex: 1, display: 'flex', gap: 10 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Search by Department Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 10px 10px 35px', borderRadius: '8px', border: '1px solid #e5e7eb', outline: 'none' }}
              />
            </div>
            <button
              className="btn btn-secondary"
              style={{ padding: "0 12px", display: "flex", alignItems: "center", justifyContent: "center" }}
              onClick={fetchDepartments}
              title="Refresh Data"
            >
              <Search size={18} />
            </button>
          </div>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
          >
            <option value="All Statuses">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div style={{ marginBottom: "10px", fontSize: "14px", color: "#6b7280" }}>
          Showing {filteredDepartments.length} of {departments.length} departments
        </div>

        {loading ? (
          <p style={{ padding: "20px", textAlign: "center" }}>Loading...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "60px" }}>S.No</th>
                <th>Department Name</th>
                <th style={{ width: "130px", textAlign: "center" }}>Status</th>
                <th style={{ width: "180px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDepartments.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: "center", padding: "20px" }}>No departments found.</td>
                </tr>
              ) : (
                filteredDepartments.map((dept, index) => (
                  <tr key={dept.dept_id}>
                    <td className="row-index">#{index + 1}</td>
                    <td style={{ fontWeight: 500, color: dept.is_active === false ? '#9ca3af' : '#111827' }}>
                      {dept.dept_name}
                      {dept.is_active === false && (
                        <span style={{ marginLeft: 8, fontSize: '0.72rem', color: '#ef4444', fontWeight: 600, letterSpacing: '0.5px' }}>HIDDEN FROM PUBLIC</span>
                      )}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <select
                        value={dept.is_active !== false ? 'Active' : 'Inactive'}
                        disabled={togglingId === dept.dept_id}
                        onChange={(e) => {
                          const isCurrentlyActive = dept.is_active !== false;
                          const wantActive = e.target.value === 'Active';
                          if (isCurrentlyActive !== wantActive) {
                            handleToggleStatus(dept);
                          }
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '20px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          border: '2px solid',
                          cursor: togglingId === dept.dept_id ? 'wait' : 'pointer',
                          outline: 'none',
                          appearance: 'auto',
                          backgroundColor: dept.is_active !== false ? '#d1fae5' : '#fee2e2',
                          color: dept.is_active !== false ? '#065f46' : '#991b1b',
                          borderColor: dept.is_active !== false ? '#34d399' : '#f87171',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <option value="Active">ACTIVE</option>
                        <option value="Inactive">INACTIVE</option>
                      </select>
                    </td>
                    <td>
                      <div className="flex-row" style={{ gap: 6 }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "6px 10px" }}
                          onClick={() => openEditModal(dept)}
                          title="Edit Department Name"
                        >
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === "add" ? "Add Department" : "Edit Department"}</h2>
              <button
                onClick={closeModal}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "#6b7280" }}
              >
                ×
              </button>
            </div>

            <div className="form-body">
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "500", color: "#374151" }}>Department Name <span style={{ color: 'red' }}>*</span></label>
              <input
                type="text"
                className="form-input"
                placeholder="Ex. Computer Science"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>
                {modalMode === "add" ? "Add Department" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FacultyView = ({ highlightId, onHighlightDone }) => {
  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState("All Departments");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("All Statuses");

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add", "edit", "view"
  const [currentFacultyId, setCurrentFacultyId] = useState(null);

  // Credentials Modal State
  const [showCredModal, setShowCredModal] = useState(false);
  const [credData, setCredData] = useState({
    faculty_id: null,
    email: "",
    password: ""
  });
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    qualification: "",
    designation: "",
    experience: "",
    email: "",
    status: "Active",
    join_date: "",
    department: "",
    gender: "Male",
    password: ""
  });

  const [formError, setFormError] = useState("");

  // ... (useEffects)

  const openCredentialsModal = async (faculty) => {
    try {
      const response = await fetch(`http://localhost:5000/api/faculty/credentials/${faculty.id}`);
      if (response.ok) {
        const data = await response.json();
        setCredData({
          faculty_id: faculty.id,
          email: faculty.email,
          password: data.password || ""
        });
      } else {
        setCredData({
          faculty_id: faculty.id,
          email: faculty.email,
          password: ""
        });
      }
    } catch (error) {
      setCredData({
        faculty_id: faculty.id,
        email: faculty.email,
        password: ""
      });
    }
    setShowCredModal(true);
  };

  const closeCredModal = () => {
    setShowCredModal(false);
    setCredData({ faculty_id: null, email: "", password: "" });
  };

  const handleCredSave = async () => {
    if (!credData.password) {
      alert("Please enter a password.");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/faculty/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: credData.faculty_id,
          username: credData.email,
          password: credData.password
        }),
      });

      if (response.ok) {
        alert("Credentials updated successfully!");
        closeCredModal();
      } else {
        const err = await response.json();
        alert(err.message || "Failed to update credentials");
      }
    } catch (error) {
      console.error("Error setting credentials:", error);
      alert("An unexpected error occurred.");
    }
  };

  // Form State - Removed duplicate


  // Handle highlighting from notifications
  useEffect(() => {
    if (highlightId && facultyList.length > 0) {
      const faculty = facultyList.find(f => f.id === highlightId);
      if (faculty) {
        setSearchQuery(faculty.name); // Search for them specifically
      }
    }
  }, [highlightId, facultyList]);

  // Fetch data on mount
  useEffect(() => {
    fetchFaculty();
    fetchDepartments();
  }, []);

  const fetchFaculty = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/faculty?t=${new Date().getTime()}`);
      if (response.ok) {
        const data = await response.json();
        setFacultyList(data);
      }
    } catch (error) {
      console.error("Error fetching faculty:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      // Admin uses the admin endpoint to see ALL departments (including inactive)
      const response = await fetch("http://localhost:5000/api/admin/departments");
      if (response.ok) {
        const data = await response.json();
        setDepartments(data);
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const handleStatusChange = async (facultyId, newStatus) => {
    setUpdatingStatusId(facultyId);
    try {
      const res = await fetch(`http://localhost:5000/api/faculty/${facultyId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        // Update locally for instant UI feedback
        setFacultyList(prev => prev.map(f =>
          f.id === facultyId ? { ...f, status: newStatus } : f
        ));
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update status');
      }
    } catch (e) {
      alert('Error updating status');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (formError) setFormError("");
  };

  const openAddModal = () => {
    setModalMode("add");
    setFormData({
      name: "",
      qualification: "",
      designation: "Assistant Professor",
      experience: "",
      email: "",
      status: "Active",
      join_date: new Date().toISOString().split('T')[0], // Default to today
      department: departments.length > 0 ? departments[0].dept_id : "",
      gender: "Male",
      password: ""
    });
    setFormError("");
    setCurrentFacultyId(null);
    setShowModal(true);
  };

  const openEditModal = (faculty) => {
    setModalMode("edit");
    fetchSingleFaculty(faculty.id);
  };

  const openViewModal = (faculty) => {
    setModalMode("view");
    fetchSingleFaculty(faculty.id);
  };

  const fetchSingleFaculty = async (id) => {
    try {
      const response = await fetch(`http://localhost:5000/api/faculty/${id}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentFacultyId(id);
        setFormData({
          name: data.name,
          qualification: data.qualification,
          designation: data.designation,
          experience: data.experience,
          email: data.email,
          status: data.status,
          join_date: data.join_date ? data.join_date : new Date().toISOString().split('T')[0],
          department: data.dept_id || (departments.length > 0 ? departments[0].dept_id : ""),
          gender: data.gender || "Male",
          password: "" // Not fetched for security, managed via separate modal
        });
        setFormError("");
        setShowModal(true);
      }
    } catch (error) {
      console.error("Error fetching single faculty:", error);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setCurrentFacultyId(null);
    setFormError("");
  };

  const handleSave = async () => {
    // Required field validation
    const requiredFields = [
      { key: 'name', label: 'Full Name' },
      { key: 'qualification', label: 'Qualification' },
      { key: 'designation', label: 'Designation' },
      { key: 'experience', label: 'Experience' },
      { key: 'email', label: 'College Email' },
      { key: 'department', label: 'Department' },
      { key: 'join_date', label: 'Join Date' }
    ];

    if (modalMode === "add") {
      requiredFields.push({ key: 'password', label: 'Password' });
    }

    for (const field of requiredFields) {
      if (!formData[field.key] && formData[field.key] !== 0) {
        setFormError(`Please enter ${field.label}`);
        return;
      }
    }

    // College email uniqueness check (case-insensitive)
    const emailLower = formData.email.trim().toLowerCase();
    const duplicateEmail = facultyList.find(f => {
      const isSameEmail = (f.email || "").toLowerCase() === emailLower;
      const isSelf = modalMode === "edit" && f.id === currentFacultyId;
      return isSameEmail && !isSelf;
    });

    if (duplicateEmail) {
      const msg = `A faculty member with the email "${duplicateEmail.email}" already exists. College emails must be unique.`;
      setFormError(msg);
      alert(msg);
      return;
    }

    // Soft duplicate check (add mode only) — matches all fields except email & password
    if (modalMode === "add") {
      const normalize = (v) => String(v || "").trim().toLowerCase();
      const similarFaculty = facultyList.find(f =>
        normalize(f.name) === normalize(formData.name) &&
        normalize(f.qualification) === normalize(formData.qualification) &&
        normalize(f.designation) === normalize(formData.designation) &&
        String(f.experience) === String(parseInt(formData.experience) || 0) &&
        String(f.dept_id) === String(formData.department) &&
        normalize(f.gender) === normalize(formData.gender) &&
        normalize(f.status) === normalize(formData.status) &&
        normalize(f.join_date) === normalize(formData.join_date)
      );

      if (similarFaculty) {
        const proceed = window.confirm(
          `⚠️ A faculty member with the same details already exists:\n\n` +
          `Name: ${similarFaculty.name}\n` +
          `Designation: ${similarFaculty.designation}\n` +
          `Department: ${similarFaculty.department}\n\n` +
          `Do you still want to add this faculty member?`
        );
        if (!proceed) return;
      }
    }

    setFormError(""); // Clear any previous errors


    try {
      let url = "http://localhost:5000/api/register";
      let method = "POST";

      if (modalMode === "edit") {
        url = `http://localhost:5000/api/faculty/${currentFacultyId}`;
        method = "PUT";
      }

      // Convert experience to integer safely
      const payload = {
        ...formData,
        experience: formData.experience ? parseInt(formData.experience) : 0
      };

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        alert(modalMode === "add" ? "Faculty added successfully!" : "Faculty updated successfully!");
        closeModal();
        fetchFaculty();
      } else {
        let errorMessage = "Failed to save faculty";
        try {
          const err = await response.json();
          errorMessage = err.message || errorMessage;
        } catch (e) {
          errorMessage = await response.text();
        }
        setFormError(errorMessage);
        alert(errorMessage); // Show popup as well
      }
    } catch (error) {
      console.error("Error saving faculty:", error);
      alert("An unexpected error occurred: " + error.message);
    }
  };


  const handleDeleteFaculty = async (id) => {
    if (!window.confirm("Are you sure you want to delete this faculty member?")) return;

    try {
      const response = await fetch(`http://localhost:5000/api/faculty/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchFaculty();
      } else {
        const err = await response.json();
        alert(err.message || "Failed to delete faculty");
      }
    } catch (error) {
      console.error("Error deleting faculty:", error);
    }
  };

  // Filtering
  const filteredFaculty = facultyList.filter(f => {
    const term = searchQuery.toLowerCase();
    const name = (f.name || "").toLowerCase();
    const email = (f.email || "").toLowerCase();
    const designation = (f.designation || "").toLowerCase();

    const matchesSearch = name.includes(term) || email.includes(term) || designation.includes(term) ||
      (f.department || "").toLowerCase().includes(term) ||
      (f.status || "").toLowerCase().includes(term);
    const matchesDept = selectedDeptFilter === "All Departments" || (f.department === selectedDeptFilter);
    const matchesStatus = selectedStatusFilter === "All Statuses" || (f.status || "Active") === selectedStatusFilter;

    return matchesSearch && matchesDept && matchesStatus;
  });

  // Debugging
  console.log("Faculty List:", facultyList);
  console.log("Search Query:", searchQuery);

  return (
    <div>
      <div className="content-header">
        <h1 className="page-title">Manage Faculty</h1>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} /> Add Faculty
        </button>
      </div>

      <div className="card" style={{ padding: '15px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <div style={{ position: 'relative', flex: 1, display: 'flex', gap: 10 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Search by Name, Email, Dept, or Status..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (highlightId && e.target.value === "" && onHighlightDone) onHighlightDone();
                }}
                style={{ width: '100%', padding: '10px 10px 10px 35px', borderRadius: '8px', border: '1px solid #e5e7eb', outline: 'none', backgroundColor: highlightId ? '#fffbeb' : 'white' }}
              />
            </div>
            <button
              className="btn btn-secondary"
              style={{ padding: "0 12px", display: "flex", alignItems: "center", justifyContent: "center" }}
              onClick={fetchFaculty}
              title="Refresh Data"
            >
              <Search size={18} />
            </button>
          </div>
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
          >
            <option>All Departments</option>
            {departments.map(dept => (
              <option key={dept.dept_id} value={dept.dept_name}>{dept.dept_name}</option>
            ))}
          </select>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
          >
            <option value="All Statuses">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>

        <div style={{ marginBottom: "10px", fontSize: "14px", color: "#6b7280" }}>
          Showing {filteredFaculty.length} of {facultyList.length} faculty members
        </div>

        {loading ? (
          <p style={{ textAlign: "center", padding: "20px" }}>Loading...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFaculty.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", padding: "20px" }}>No faculty found.</td>
                </tr>
              ) : (
                filteredFaculty.map((faculty, index) => (
                  <tr key={faculty.id} className="fade-in">
                    <td>#{index + 1}</td>
                    <td style={{ fontWeight: 600 }}>{faculty.name}</td>
                    <td style={{ color: '#4b5563' }}>{faculty.designation}</td>
                    <td style={{ color: '#4b5563' }}>{faculty.department}</td>
                    <td>
                      <select
                        value={faculty.status || 'Active'}
                        disabled={updatingStatusId === faculty.id}
                        onChange={(e) => handleStatusChange(faculty.id, e.target.value)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '20px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          border: '2px solid',
                          cursor: updatingStatusId === faculty.id ? 'wait' : 'pointer',
                          outline: 'none',
                          appearance: 'auto',
                          backgroundColor: faculty.status === 'Active' ? '#d1fae5' : faculty.status === 'Inactive' ? '#fee2e2' : '#dbeafe',
                          color: faculty.status === 'Active' ? '#065f46' : faculty.status === 'Inactive' ? '#991b1b' : '#1e40af',
                          borderColor: faculty.status === 'Active' ? '#34d399' : faculty.status === 'Inactive' ? '#f87171' : '#60a5fa',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <option value="Active">ACTIVE</option>
                        <option value="Inactive">INACTIVE</option>
                        <option value="On Leave">ON LEAVE</option>
                      </select>
                    </td>
                    <td>
                      <div className="flex-row">
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() => openViewModal(faculty)}
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() => openEditModal(faculty)}
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px' }}
                          onClick={() => openCredentialsModal(faculty)}
                          title="Set Login Credentials"
                        >
                          <Lock size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Credentials Modal */}
      {showCredModal && (
        <div className="modal-overlay" onClick={closeCredModal}>
          <div className="modal-content" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Faculty Credentials</h2>
              <button
                onClick={closeCredModal}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "#6b7280" }}
              >
                ×
              </button>
            </div>

            <div className="form-body">
              <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "15px" }}>
                Faculty members use their <strong>College Email</strong> as their username.
              </p>

              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Username (Email)</label>
                <input
                  type="text"
                  className="form-input"
                  value={credData.email}
                  disabled
                  style={{ backgroundColor: "#f3f4f6", cursor: "not-allowed" }}
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Password</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter or edit password"
                  value={credData.password}
                  onChange={(e) => setCredData({ ...credData, password: e.target.value })}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeCredModal}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCredSave}>Update Credentials</button>
            </div>
          </div>
        </div>
      )}

      {/* Faculty Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalMode === "add" ? "Add Faculty" : modalMode === "edit" ? "Edit Faculty" : "Faculty Details"}
              </h2>
              <button
                onClick={closeModal}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "#6b7280" }}
              >
                ×
              </button>
            </div>

            <div className="form-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Full Name <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="text"
                  name="name"
                  className="form-input"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                  placeholder="Enter full name"
                />
              </div>

              {formError && (
                <div style={{
                  gridColumn: 'span 2',
                  backgroundColor: '#fee2e2',
                  color: '#b91c1c',
                  padding: '10px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  border: '1px solid #fecaca',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ fontWeight: 'bold' }}>⚠️</span> {formError}
                </div>
              )}

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Qualification <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="text"
                  name="qualification"
                  className="form-input"
                  value={formData.qualification}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Designation <span style={{ color: 'red' }}>*</span></label>
                <select
                  name="designation"
                  className="form-input"
                  value={formData.designation}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                >
                  <option value="Head of Department">Head of Department</option>
                  <option value="Professor">Professor</option>
                  <option value="Assistant Professor">Assistant Professor</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Experience (Years) <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="number"
                  name="experience"
                  className="form-input"
                  value={formData.experience}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Gender</label>
                <select
                  name="gender"
                  className="form-input"
                  value={formData.gender}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>College Email <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="email"
                  name="email"
                  className="form-input"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Department <span style={{ color: 'red' }}>*</span></label>
                <select
                  name="department"
                  className="form-input"
                  value={formData.department}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept.dept_id} value={dept.dept_id}>{dept.dept_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Join Date <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="date"
                  name="join_date"
                  className="form-input"
                  value={formData.join_date}
                  onChange={handleInputChange}
                  disabled={modalMode === "view"}
                />
              </div>

              {modalMode === "add" && (
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "500", color: "#374151" }}>Password <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="text"
                    name="password"
                    className="form-input"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Set initial login password"
                  />
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                {modalMode === "view" ? "Close" : "Cancel"}
              </button>
              {modalMode !== "view" && (
                <button className="btn btn-primary" onClick={handleSave}>
                  {modalMode === "add" ? "Add Faculty" : "Save Changes"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ContributionTypesView = ({ onTypeChange }) => {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({ category: "Activity", name: "" });
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  useEffect(() => {
    fetchTypes();
  }, []);

  const fetchTypes = async () => {
    try {
      // Use admin endpoint to get ALL types (including inactive)
      const response = await fetch("http://localhost:5000/api/admin/contribution-types");
      if (response.ok) {
        const data = await response.json();
        const mappedData = data.map(t => ({
          id: t.activity_type_id,
          category: t.category,
          name: t.name,
          is_active: t.is_active !== false
        }));
        setTypes(mappedData);
      }
    } catch (error) {
      console.error("Error fetching types:", error);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setModalMode("add");
    setFormData({ category: "Activity", name: "" });
    setShowModal(true);
  };

  const openEditModal = (t) => {
    setModalMode("edit");
    setFormData({ category: t.category, name: t.name });
    setCurrentId(t.id);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return;

    const nameLower = formData.name.trim().toLowerCase();
    const categoryLower = formData.category.trim().toLowerCase();
    const duplicate = types.find(t => {
      const isSameName = t.name.toLowerCase() === nameLower;
      const isSameCategory = t.category.toLowerCase() === categoryLower;
      const isSelf = modalMode === "edit" && t.id === currentId;
      return isSameName && isSameCategory && !isSelf;
    });

    if (duplicate) {
      alert(`"${duplicate.name}" already exists under the "${duplicate.category}" category. Please use a different name.`);
      return;
    }

    const coreCategories = ["Activity", "Publication", "Patent"];
    const allExistingCategories = Array.from(new Set([...coreCategories, ...types.map(t => t.category)]));
    const isExactExistingCategory = allExistingCategories.includes(formData.category);
    if (!isExactExistingCategory) {
      const caseInsensitiveDuplicate = allExistingCategories.find(c => c.toLowerCase() === categoryLower);
      if (caseInsensitiveDuplicate) {
        alert(`Category "${formData.category}" already exists as "${caseInsensitiveDuplicate}".`);
        return;
      }
    }

    try {
      const url = modalMode === "add"
        ? "http://localhost:5000/api/contribution-types"
        : `http://localhost:5000/api/contribution-types/${currentId}`;
      const method = modalMode === "add" ? "POST" : "PUT";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setShowModal(false);
        await fetchTypes();
        if (onTypeChange) await onTypeChange();
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.message || 'Failed to save'}`);
      }
    } catch (error) {
      console.error("Error saving type:", error);
    }
  };

  const handleToggleStatus = async (t) => {
    setTogglingId(t.id);
    try {
      const res = await fetch(`http://localhost:5000/api/contribution-types/${t.id}/toggle-status`, {
        method: "PATCH"
      });
      if (res.ok) {
        await fetchTypes();
        if (onTypeChange) await onTypeChange();
      } else {
        const err = await res.json();
        alert(err.message || "Failed to update status");
      }
    } catch (e) {
      alert("Error updating status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this contribution type? This will fail if any contributions are using this type.")) return;
    try {
      const response = await fetch(`http://localhost:5000/api/contribution-types/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (response.ok) {
        alert(data.message || "Contribution type deleted successfully");
        await fetchTypes();
        if (onTypeChange) await onTypeChange();
      } else {
        alert(data.message || "Failed to delete contribution type");
      }
    } catch (error) {
      alert("Error deleting contribution type");
    }
  };

  const uniqueExistingCategories = Array.from(new Set(types.map(t => t.category)));
  const coreCategories = ["Activity", "Publication", "Patent"];
  const customCategoriesInDB = uniqueExistingCategories.filter(c => !coreCategories.includes(c));

  const filteredTypes = types.filter(t => {
    const catMatch = filterCategory === "All" || t.category === filterCategory;
    const statusMatch = filterStatus === "All"
      || (filterStatus === "Active" && t.is_active)
      || (filterStatus === "Inactive" && !t.is_active);
    return catMatch && statusMatch;
  });

  return (
    <div>
      <div className="content-header">
        <div>
          <h1 className="page-title">Contribution Types</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: '#6b7280' }}>Filter:</span>
            <select
              className="form-input"
              style={{ width: 'auto', padding: '5px 15px', height: '35px' }}
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {uniqueExistingCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              className="form-input"
              style={{ width: 'auto', padding: '5px 15px', height: '35px' }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} /> Add Contribution Type
        </button>
      </div>

      <div className="card">
        {loading ? <p>Loading...</p> : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Type Name</th>
                <th style={{ width: '120px', textAlign: 'center' }}>Status</th>
                <th style={{ width: '200px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTypes.length === 0
                ? <tr><td colSpan="4" style={{ textAlign: "center" }}>No types found.</td></tr>
                : filteredTypes.map(t => (
                  <tr key={t.id}>
                    <td><span className="badge badge-yellow">{t.category}</span></td>
                    <td style={{ fontWeight: 500, color: t.is_active ? '#111827' : '#9ca3af' }}>
                      {t.name}
                      {!t.is_active && (
                        <span style={{ marginLeft: 8, fontSize: '0.7rem', color: '#ef4444', fontWeight: 700 }}>DISABLED</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <select
                        value={t.is_active ? 'Active' : 'Inactive'}
                        disabled={togglingId === t.id}
                        onChange={(e) => {
                          const isCurrentlyActive = t.is_active;
                          const wantActive = e.target.value === 'Active';
                          if (isCurrentlyActive !== wantActive) {
                            handleToggleStatus(t);
                          }
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '20px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          border: '2px solid',
                          cursor: togglingId === t.id ? 'wait' : 'pointer',
                          outline: 'none',
                          appearance: 'auto',
                          backgroundColor: t.is_active ? '#d1fae5' : '#fee2e2',
                          color: t.is_active ? '#065f46' : '#991b1b',
                          borderColor: t.is_active ? '#34d399' : '#f87171',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <option value="Active">ACTIVE</option>
                        <option value="Inactive">INACTIVE</option>
                      </select>
                    </td>
                    <td>
                      <div className="flex-row" style={{ gap: 5 }}>
                        <button className="btn btn-secondary" style={{ padding: '6px 10px' }} onClick={() => openEditModal(t)} title="Edit"><Edit size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === "add" ? "Add Type" : "Edit Type"}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", fontSize: "1.5rem" }}>×</button>
            </div>
            <div className="form-body">
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Category</label>
              <select
                className="form-input"
                value={uniqueExistingCategories.includes(formData.category) ? formData.category : "Other"}
                onChange={e => {
                  if (e.target.value === "Other") {
                    setFormData({ ...formData, category: "" });
                  } else {
                    setFormData({ ...formData, category: e.target.value });
                  }
                }}
                style={{ marginBottom: "10px" }}
              >
                <option value="Activity">Activity</option>
                <option value="Publication">Publication</option>
                <option value="Patent">Patent</option>
                {customCategoriesInDB.map(c => <option key={c} value={c}>{c}</option>)}
                <option value="Other">Other (Add New Category...)</option>
              </select>

              {!uniqueExistingCategories.includes(formData.category) && (
                <input
                  type="text"
                  className="form-input"
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  style={{ marginBottom: "15px" }}
                  placeholder="Type new category name..."
                  autoFocus
                />
              )}

              <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Type Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex. Conference, Seminar, Patent"
              />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{modalMode === "add" ? "Add" : "Save"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ContributionView = ({ type, subType, highlightId, onHighlightDone, contributionTypes = [] }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterActive, setFilterActive] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  // Approval Modal State
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [remark, setRemark] = useState("");

  // Add/Edit Remark Modal State
  const [showEditRemarkModal, setShowEditRemarkModal] = useState(false);
  const [editRemarkForm, setEditRemarkForm] = useState({
    activity_master_id: null,
    title: "",
    remark: "",
    approval_status: "Pending"
  });

  // Admin Actions Modal State
  const [showAdminActionsModal, setShowAdminActionsModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Edit Contribution (Admin Panel)
  const [showContribModal, setShowContribModal] = useState(false);
  const [contribForm, setContribForm] = useState({});
  const [currentMasterId, setCurrentMasterId] = useState(null);

  // Full Details State
  const [showFullDetailModal, setShowFullDetailModal] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState(null);

  useEffect(() => {
    fetchData();
  }, [type]);

  useEffect(() => {
    if (subType) setFilterType(subType);
    else setFilterType("All");
  }, [subType]);

  // Effect to scroll to highlightId
  useEffect(() => {
    if (!loading && highlightId && data.length > 0) {
      setTimeout(() => {
        const row = document.getElementById(`contrib-row-${highlightId}`);
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          row.style.backgroundColor = '#fff7ed';
          setTimeout(() => {
            row.style.transition = 'background-color 2s ease';
            row.style.backgroundColor = 'transparent';
            if (onHighlightDone) onHighlightDone();
          }, 3000);
        }
      }, 500);
    }
  }, [loading, highlightId, data]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/admin/contributions/${type.toLowerCase()}`);
      if (response.ok) {
        const result = await response.json();
        setData(result);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    const confirmed = window.confirm("Are you sure you want to approve this contribution? Once approved, it cannot be rejected later.");
    if (!confirmed) return;

    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ master_id: id, status: "Approved" })
      });
      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error("Error approving:", error);
    }
  };

  const openDisapproveModal = (id) => {
    setCurrentId(id);
    setRemark("");
    setShowRemarkModal(true);
  };

  const handleDisapprove = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ master_id: currentId, status: "Rejected", remark })
      });
      if (response.ok) {
        setShowRemarkModal(false);
        fetchData();
      }
    } catch (error) {
      console.error("Error disapproving:", error);
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const res = await fetch(`http://localhost:5000/api/admin/contributions/${item.activity_master_id}/toggle-status`, {
        method: "PATCH"
      });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || "Failed to update status");
      }
    } catch (error) {
      alert("Error updating status");
    }
  };

  const openEditRemarkModal = (item) => {
    setEditRemarkForm({
      activity_master_id: item.activity_master_id,
      title: item.title,
      remark: item.admin_remark || "",
      approval_status: item.approval_status || "Pending"
    });
    setShowEditRemarkModal(true);
  };

  const handleSaveRemark = async () => {
    // If setting to approved, ask for confirmation
    if (editRemarkForm.approval_status === 'Approved' && (!selectedItem || selectedItem.approval_status !== 'Approved')) {
      const confirmed = window.confirm("Are you sure you want to approve this contribution? Once approved, it cannot be rejected later.");
      if (!confirmed) return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/contribution/remark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity_master_id: editRemarkForm.activity_master_id,
          remark: editRemarkForm.remark,
          approval_status: editRemarkForm.approval_status
        })
      });

      if (response.ok) {
        alert("Remark saved successfully!");
        setShowEditRemarkModal(false);
        setShowAdminActionsModal(false);
        fetchData();
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.message || 'Failed to save remark'}`);
      }
    } catch (error) {
      console.error("Error saving remark:", error);
      alert("Error saving remark");
    }
  };

  const openAdminActionsModal = (item) => {
    setSelectedItem(item);
    setEditRemarkForm({
      activity_master_id: item.activity_master_id,
      title: item.title,
      remark: item.admin_remark || "",
      approval_status: item.approval_status || "Pending"
    });
    setShowAdminActionsModal(true);
  };

  const openFullDetailModal = (item) => {
    setSelectedDetailItem(item);
    setShowFullDetailModal(true);
  };

  const openAdminEditContribModal = (item) => {
    setCurrentMasterId(item.activity_master_id);
    setContribForm({
      title: item.title,
      year: item.year,
      activity_type_id: contributionTypes.find(t => t.name === item.type_name)?.activity_type_id || "",
      organizer: item.organizer || "",
      venue: item.venue || "",
      duration: item.duration || "",
      certificate_url: item.certificate_url || "",
      journal_or_conference: item.journal_or_conference || "",
      issn_isbn: item.issn_isbn || "",
      authors: item.authors || "",
      publication_url: item.publication_url || "",
      patent_no: item.patent_no || "",
      status: item.status || "Published",
      application_date: item.application_date || "",
      award_name: item.award_name || "",
      awarded_by: item.awarded_by || "",
      award_date: item.award_date || "",
      admin_remark: item.admin_remark || ""
    });
    setShowContribModal(true);
  };

  const handleQuickApprove = async () => {
    const confirmed = window.confirm("Are you sure you want to approve this contribution? Once approved, it cannot be rejected later.");
    if (!confirmed) return;

    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          master_id: selectedItem.activity_master_id,
          status: "Approved",
          remark: editRemarkForm.remark
        })
      });
      if (response.ok) {
        setShowAdminActionsModal(false);
        fetchData();
      }
    } catch (error) {
      console.error("Error approving:", error);
    }
  };

  const handleQuickDisapprove = async () => {
    if (!editRemarkForm.remark.trim()) {
      alert("Please enter a remark before disapproving.");
      return;
    }
    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          master_id: selectedItem.activity_master_id,
          status: "Rejected",
          remark: editRemarkForm.remark
        })
      });
      if (response.ok) {
        setShowAdminActionsModal(false);
        fetchData();
      }
    } catch (error) {
      console.error("Error disapproving:", error);
    }
  };

  const openEditRemarkFromActions = () => {
    setEditRemarkForm({
      activity_master_id: selectedItem.activity_master_id,
      title: selectedItem.title,
      remark: selectedItem.admin_remark || "",
      approval_status: selectedItem.approval_status || "Pending"
    });
    setShowEditRemarkModal(true);
  };

  const types = Array.from(new Set(data.map(item => item.type_name)));

  const filteredData = data
    .filter(item => {
      const statusMatch = filterStatus === "All" || (item.approval_status || 'Pending') === filterStatus;
      const typeMatch = filterType === "All" || item.type_name === filterType;
      const searchMatch = !searchQuery ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.faculty_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.type_name.toLowerCase().includes(searchQuery.toLowerCase());

      const activeMatch = filterActive === "All" ||
        (filterActive === "Active" && item.is_active !== false) ||
        (filterActive === "Inactive" && item.is_active === false) ||
        (filterActive === "Requested" && item.activation_requested === true);
      return statusMatch && typeMatch && searchMatch && activeMatch;
    })
    .sort((a, b) => {
      if (sortOrder === "asc") return a.year - b.year;
      return b.year - a.year;
    });

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">{type} Contributions</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn btn-primary"
            onClick={fetchData}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #0b1c2d 0%, #1a3a52 100%)',
              border: 'none',
              boxShadow: '0 4px 12px rgba(11, 28, 45, 0.3)',
              transition: 'all 0.3s ease'
            }}
          >
            <RotateCcw size={18} />
            Refresh List
          </button>
        </div>
      </div>

      {/* Filter and Sort Controls */}
      <div className="card" style={{ padding: "20px", marginBottom: "20px", display: "flex", flexWrap: "wrap", gap: "15px", alignItems: "center", background: "#f8fafc" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: "250px" }}>
          <div style={{ position: "relative", width: "100%" }}>
            <Search size={18} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <input
              type="text"
              className="form-input"
              style={{ margin: 0, paddingLeft: "40px", width: "100%" }}
              placeholder="Search by title or faculty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>



        <select
          className="form-input"
          style={{ width: "auto", minWidth: "150px", margin: 0, padding: "8px 12px" }}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="All">All statuses</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          <option value="Pending">Pending</option>
        </select>

        <select
          className="form-input"
          style={{ width: "auto", minWidth: "150px", margin: 0, padding: "8px 12px" }}
          value={filterActive}
          onChange={(e) => setFilterActive(e.target.value)}
        >
          <option value="All">All Visibility</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Requested">Activation Requested</option>
        </select>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#475569" }}>SORT:</span>
          <button
            className="btn btn-secondary"
            style={{ padding: "8px 15px", display: "flex", alignItems: "center", gap: "5px", fontSize: "0.85rem" }}
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          >
            <Clock size={16} /> {sortOrder === "asc" ? "Oldest First" : "Newest First"}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: "0" }}>
        {loading ? (
          <p style={{ padding: "40px", textAlign: "center" }}>Loading...</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Faculty</th>
                  <th>Sub-Type</th>
                  {type === 'Activity' && <th>Organizer</th>}
                  {type === 'Publication' && <th>Journal/Conference</th>}
                  {type === 'Patent' && <th>Patent Status</th>}
                  <th>Year</th>
                  <th>Proof</th>
                  <th>Approval Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.length === 0 ? (
                  <tr><td colSpan="10" style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>No records found.</td></tr>
                ) : filteredData.map((item, idx) => (
                  <tr key={idx} id={`contrib-row-${item.activity_master_id}`}>
                    <td style={{ fontWeight: 600 }}>
                      <button
                        onClick={() => openFullDetailModal(item)}
                        style={{ background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer', textAlign: 'left', fontWeight: 600, color: '#0b1c2d', textDecoration: 'underline' }}
                      >
                        {item.title}
                        {item.is_active === false && (
                          <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#ef4444', fontWeight: 700, padding: '2px 6px', backgroundColor: '#fee2e2', borderRadius: '4px', textTransform: 'uppercase' }}>DISABLED</span>
                        )}
                        {item.activation_requested && (
                          <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#1e40af', fontWeight: 700, padding: '2px 6px', backgroundColor: '#dbeafe', borderRadius: '4px', textTransform: 'uppercase' }}>ACTIVATION REQUESTED</span>
                        )}
                      </button>
                    </td>
                    <td>{item.faculty_name}</td>
                    <td><span className="badge badge-blue">{item.type_name}</span></td>
                    {type === 'Activity' && <td>{item.organizer}</td>}
                    {type === 'Publication' && <td>{item.journal_or_conference}</td>}
                    {type === 'Patent' && <td>{item.status}</td>}
                    <td>{item.year}</td>
                    <td>
                      {item.certificate_url ? (
                        <button
                          className="btn btn-secondary"
                          style={{ padding: "4px 8px", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "4px", color: "#2563eb", backgroundColor: "#eff6ff", borderColor: "#93c5fd" }}
                          onClick={() => window.open(item.certificate_url, '_blank')}
                        >
                          <FileText size={14} /> View
                        </button>
                      ) : (
                        <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>No Proof</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span className={`badge ${item.approval_status === 'Approved' ? 'badge-green' : item.approval_status === 'Rejected' ? 'badge-red' : 'badge-yellow'}`}>
                          {item.approval_status || 'Pending'}
                        </span>
                        {item.admin_remark && (
                          <span style={{ fontSize: '0.7rem', color: '#6b7280', maxWidth: '150px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.admin_remark}>
                            Note: {item.admin_remark}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex-row">
                        <button
                          className="btn btn-secondary"
                          title="View Full Details"
                          onClick={() => openFullDetailModal(item)}
                          style={{
                            width: '32px', height: '32px', padding: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: '8px', color: '#6366f1', backgroundColor: '#eef2ff', borderColor: '#c7d2fe'
                          }}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="btn btn-secondary"
                          title="Admin Actions"
                          onClick={() => openAdminActionsModal(item)}
                          style={{
                            width: '32px',
                            height: '32px',
                            padding: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '16px',
                            fontWeight: '600',
                            color: '#111827',
                            border: '2px solid #111827',
                            borderRadius: '8px',
                            fontFamily: 'system-ui, -apple-system, sans-serif',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.backgroundColor = '#111827';
                            e.currentTarget.style.color = 'white';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.backgroundColor = 'white';
                            e.currentTarget.style.color = '#111827';
                          }}
                        >
                          A
                        </button>

                        {(item.approval_status === 'Approved' || item.approval_status === 'Rejected') && (
                          <>
                            <button
                              className="btn btn-secondary"
                              style={{
                                width: '32px', height: '32px', padding: 0,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                borderRadius: '8px'
                              }}
                              onClick={() => {
                                if (item.approval_status === "Pending" || !item.approval_status) {
                                  alert("Please Approve or Disapprove this contribution before editing it.");
                                } else {
                                  openAdminEditContribModal(item);
                                }
                              }}
                              title="Edit"
                            >
                              <Edit size={16} />
                            </button>
                            <select
                              value={item.is_active !== false ? 'Active' : 'Inactive'}
                              onChange={(e) => {
                                const wantActive = e.target.value === 'Active';
                                const isActive = item.is_active !== false;
                                if (wantActive !== isActive) {
                                  handleToggleStatus(item);
                                }
                              }}
                              style={{
                                padding: '5px',
                                borderRadius: '8px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                border: '1px solid',
                                cursor: 'pointer',
                                outline: 'none',
                                appearance: 'auto',
                                backgroundColor: item.is_active !== false ? '#ecfdf5' : '#fef2f2',
                                color: item.is_active !== false ? '#065f46' : '#991b1b',
                                borderColor: item.is_active !== false ? '#a7f3d0' : '#fecaca',
                              }}
                              title="Toggle public visibility"
                            >
                              <option value="Active">Active</option>
                              <option value="Inactive">Inactive</option>
                            </select>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showRemarkModal && (
        <div className="modal-overlay" onClick={() => setShowRemarkModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Disapproval Remark</h2>
              <button onClick={() => setShowRemarkModal(false)} className="close-btn">×</button>
            </div>
            <div className="form-body">
              <label className="form-label">Reason for disapproval/Status Note</label>
              <textarea
                className="form-input"
                rows="4"
                value={remark}
                onChange={e => setRemark(e.target.value)}
                placeholder="Enter remark for the faculty..."
                autoFocus
              ></textarea>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRemarkModal(false)}>Cancel</button>
              <button
                className="btn btn-danger"
                onClick={handleDisapprove}
              >
                Submit Disapproval
              </button>
            </div>
          </div>
        </div>
      )}

      {showContribModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ width: "600px", zIndex: 1000 }}>
            <div className="modal-header">
              <h2 className="modal-title">Edit {type}</h2>
              <button onClick={() => setShowContribModal(false)} className="close-btn">×</button>
            </div>
            <div className="form-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
              <div style={{ gridColumn: "span 2" }}>
                <label className="form-label">Title</label>
                <input
                  className="form-input"
                  value={contribForm.title || ""}
                  onChange={e => setContribForm({ ...contribForm, title: e.target.value })}
                  placeholder="Enter title"
                />
              </div>
              <div>
                <label className="form-label">Type</label>
                <select
                  className="form-input"
                  value={contribForm.activity_type_id || ""}
                  onChange={e => setContribForm({ ...contribForm, activity_type_id: e.target.value })}
                >
                  <option value="">Select Type</option>
                  {contributionTypes
                    .filter(t => t.category.toLowerCase() === (type.toLowerCase() === 'achievement' ? 'achievement' : type.toLowerCase()))
                    .map(t => (
                      <option key={t.activity_type_id} value={t.activity_type_id}>{t.name}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="form-label">Year</label>
                <input
                  type="number"
                  className="form-input"
                  value={contribForm.year || ""}
                  onChange={e => setContribForm({ ...contribForm, year: e.target.value })}
                />
              </div>

              {type.toLowerCase() === 'activity' && (
                <>
                  <div style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Organizer</label>
                    <input className="form-input" value={contribForm.organizer || ""} onChange={e => setContribForm({ ...contribForm, organizer: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Venue</label>
                    <input className="form-input" value={contribForm.venue || ""} onChange={e => setContribForm({ ...contribForm, venue: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Duration (HR : MIN : SEC)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <input
                          type="number" min="0" placeholder="00" className="form-input"
                          style={{ padding: '8px 24px 8px 8px', textAlign: 'center', fontSize: '0.95rem' }}
                          value={(contribForm.duration || '').split(':')[0] || ''}
                          onChange={e => {
                            const p = (contribForm.duration || '00:00:00').split(':');
                            setContribForm({ ...contribForm, duration: `${e.target.value}:${p[1] || '00'}:${p[2] || '00'}` });
                          }}
                        />
                        <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '11px', fontWeight: 600 }}>h</span>
                      </div>
                      <span style={{ fontWeight: 700, color: '#374151' }}>:</span>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <input
                          type="number" min="0" max="59" placeholder="00" className="form-input"
                          style={{ padding: '8px 24px 8px 8px', textAlign: 'center', fontSize: '0.95rem' }}
                          value={(contribForm.duration || '').split(':')[1] || ''}
                          onChange={e => {
                            const p = (contribForm.duration || '00:00:00').split(':');
                            setContribForm({ ...contribForm, duration: `${p[0] || '00'}:${e.target.value}:${p[2] || '00'}` });
                          }}
                        />
                        <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '11px', fontWeight: 600 }}>m</span>
                      </div>
                      <span style={{ fontWeight: 700, color: '#374151' }}>:</span>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <input
                          type="number" min="0" max="59" placeholder="00" className="form-input"
                          style={{ padding: '8px 24px 8px 8px', textAlign: 'center', fontSize: '0.95rem' }}
                          value={(contribForm.duration || '').split(':')[2] || ''}
                          onChange={e => {
                            const p = (contribForm.duration || '00:00:00').split(':');
                            setContribForm({ ...contribForm, duration: `${p[0] || '00'}:${p[1] || '00'}:${e.target.value}` });
                          }}
                        />
                        <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '11px', fontWeight: 600 }}>s</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {type.toLowerCase() === 'publication' && (
                <>
                  <div style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Journal / Conference Name</label>
                    <input className="form-input" value={contribForm.journal_or_conference || ""} onChange={e => setContribForm({ ...contribForm, journal_or_conference: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">ISSN / ISBN</label>
                    <input className="form-input" value={contribForm.issn_isbn || ""} onChange={e => setContribForm({ ...contribForm, issn_isbn: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">URL</label>
                    <input className="form-input" value={contribForm.publication_url || ""} onChange={e => setContribForm({ ...contribForm, publication_url: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Authors</label>
                    <input className="form-input" value={contribForm.authors || ""} onChange={e => setContribForm({ ...contribForm, authors: e.target.value })} />
                  </div>
                </>
              )}

              {type.toLowerCase() === 'patent' && (
                <>
                  <div>
                    <label className="form-label">Patent Number</label>
                    <input className="form-input" value={contribForm.patent_no || ""} onChange={e => setContribForm({ ...contribForm, patent_no: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Status</label>
                    <select className="form-input" value={contribForm.status || ""} onChange={e => setContribForm({ ...contribForm, status: e.target.value })}>
                      <option value="Published">Published</option>
                      <option value="Granted">Granted</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Application Date</label>
                    <input type="date" className="form-input" value={contribForm.application_date || ""} onChange={e => setContribForm({ ...contribForm, application_date: e.target.value })} />
                  </div>
                </>
              )}

              {type.toLowerCase() === 'achievement' && (
                <>
                  <div style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Award Name</label>
                    <input className="form-input" value={contribForm.award_name || ""} onChange={e => setContribForm({ ...contribForm, award_name: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Awarded By</label>
                    <input className="form-input" value={contribForm.awarded_by || ""} onChange={e => setContribForm({ ...contribForm, awarded_by: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label">Award Date</label>
                    <input type="date" className="form-input" value={contribForm.award_date || ""} onChange={e => setContribForm({ ...contribForm, award_date: e.target.value })} />
                  </div>
                </>
              )}

              {/* Proof / Certificate for all types */}
              <div style={{ gridColumn: "span 2" }}>
                <label className="form-label">Proof / Certificate</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    type="text"
                    className="form-input"
                    value={contribForm.certificate_url || ""}
                    onChange={e => setContribForm({ ...contribForm, certificate_url: e.target.value })}
                    placeholder="URL or upload file"
                  />
                  <label className="btn btn-secondary" style={{ cursor: "pointer", padding: "8px 12px", whiteSpace: "nowrap" }}>
                    Upload
                    <input
                      type="file"
                      style={{ display: "none" }}
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const formData = new FormData();
                          formData.append("file", file);
                          try {
                            const res = await fetch("http://localhost:5000/api/upload-certificate", {
                              method: "POST",
                              body: formData
                            });
                            if (res.ok) {
                              const data = await res.json();
                              setContribForm(prev => ({ ...prev, certificate_url: data.url }));
                            }
                          } catch (err) { alert("Upload failed"); }
                        }
                      }}
                    />
                  </label>
                  {contribForm.certificate_url && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => window.open(contribForm.certificate_url, '_blank')}
                      title="View Current Certificate"
                    >
                      <Eye size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Admin Remark */}
              <div style={{ gridColumn: "span 2" }}>
                <label className="form-label">Admin Remark / Feedback</label>
                <textarea
                  className="form-input"
                  rows="2"
                  value={contribForm.admin_remark || ""}
                  onChange={e => setContribForm({ ...contribForm, admin_remark: e.target.value })}
                  placeholder="Enter remark for the faculty..."
                  style={{ wordBreak: 'break-all' }}
                ></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowContribModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={async () => {
                try {
                  const url = `http://localhost:5000/api/${type.toLowerCase()}/${currentMasterId}`;
                  const response = await fetch(url, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ...contribForm })
                  });
                  if (response.ok) {
                    alert(`${type} updated!`);
                    setShowContribModal(false);
                    fetchData();
                  } else {
                    const errorData = await response.json();
                    alert(`Error: ${errorData.message || 'Failed to save'}`);
                  }
                } catch (e) { alert("Error updating contribution"); }
              }}>Update Contribution</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Remark Modal */}
      {showEditRemarkModal && (
        <div className="modal-overlay" onClick={() => setShowEditRemarkModal(false)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add/Edit Remark</h2>
              <button onClick={() => setShowEditRemarkModal(false)} className="close-btn">×</button>
            </div>
            <div className="form-body">
              <div style={{ marginBottom: '15px' }}>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Contribution:</label>
                <p style={{ color: '#6b7280' }}>{editRemarkForm.title}</p>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Approval Status:</label>
                <select
                  className="form-input"
                  value={editRemarkForm.approval_status}
                  onChange={e => setEditRemarkForm({ ...editRemarkForm, approval_status: e.target.value })}
                  disabled={selectedItem?.approval_status === 'Approved'}
                >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
                {selectedItem?.approval_status === 'Approved' && (
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>Status is locked once approved.</p>
                )}
              </div>
              <div>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Remark:</label>
                <textarea
                  className="form-input"
                  rows="5"
                  value={editRemarkForm.remark}
                  onChange={e => setEditRemarkForm({ ...editRemarkForm, remark: e.target.value })}
                  placeholder="Enter your remark here..."
                  style={{ wordBreak: 'break-all' }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditRemarkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveRemark}>Save Remark</button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Admin Actions Modal — Premium UI */}


      {/* Full Detail Modal */}
      {showFullDetailModal && selectedDetailItem && (
        <div className="modal-overlay" onClick={() => setShowFullDetailModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '600px', maxWidth: '90vw' }}>
            <div className="modal-header">
              <h2 className="modal-title">Full Details</h2>
              <button
                onClick={() => setShowFullDetailModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "#6b7280" }}
              >
                ×
              </button>
            </div>
            <div className="form-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div style={{ gridColumn: 'span 2', background: '#f9fafb', padding: '15px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                  <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Contribution Title</label>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#111827', margin: '4px 0', wordBreak: 'break-all' }}>{selectedDetailItem.title}</div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <span className="badge badge-blue">{selectedDetailItem.type_name}</span>
                    <span className={`badge ${selectedDetailItem.approval_status === 'Approved' ? 'badge-green' : selectedDetailItem.approval_status === 'Rejected' ? 'badge-red' : 'badge-yellow'}`}>
                      {selectedDetailItem.approval_status || 'Pending'}
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Faculty Name</label>
                  <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.faculty_name}</div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Year</label>
                  <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.year}</div>
                </div>

                {/* Activity Fields */}
                {type.toLowerCase() === 'activity' && (
                  <>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Organizer</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.organizer || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Venue</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.venue || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Duration</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.duration || 'N/A'}</div>
                    </div>
                  </>
                )}

                {/* Publication Fields */}
                {type.toLowerCase() === 'publication' && (
                  <>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Journal / Conference</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.journal_or_conference || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>ISSN / ISBN</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.issn_isbn || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Link</label>
                      <div style={{ wordBreak: 'break-all' }}>
                        {selectedDetailItem.publication_url && !selectedDetailItem.publication_url.includes('example.com') ? (
                          <a href={selectedDetailItem.publication_url} target="_blank" rel="noreferrer" style={{ color: '#6366f1', fontWeight: 600 }}>{selectedDetailItem.publication_url}</a>
                        ) : 'N/A'}
                      </div>
                      {/* QR Code for the publication link */}
                      {selectedDetailItem.publication_url && !selectedDetailItem.publication_url.includes('example.com') && (
                        <div style={{
                          marginTop: '14px',
                          padding: '14px',
                          background: 'linear-gradient(135deg, #f8faff 0%, #eef2ff 100%)',
                          border: '1.5px solid #c7d2fe',
                          borderRadius: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '10px'
                        }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h.01M14 18h.01M18 14h.01M18 18h.01M18 21v-3M21 18h-3M21 14h-3M14 21v-3" /></svg>
                            Scan QR to open link
                          </div>
                          <div style={{
                            padding: '10px',
                            background: 'white',
                            borderRadius: '10px',
                            boxShadow: '0 2px 12px rgba(99,102,241,0.12)'
                          }}>
                            <QRCodeSVG
                              value={selectedDetailItem.publication_url}
                              size={140}
                              bgColor="#ffffff"
                              fgColor="#111827"
                              level="M"
                              includeMargin={false}
                            />
                          </div>
                          <div style={{ fontSize: '0.68rem', color: '#6b7280', textAlign: 'center', lineHeight: 1.4 }}>
                            Point your camera at the code<br />to visit the publication page
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Authors</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.authors || 'N/A'}</div>
                    </div>
                  </>
                )}

                {/* Patent Fields */}
                {type.toLowerCase() === 'patent' && (
                  <>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Patent Number</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.patent_no || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Status</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.status || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Application Date</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.application_date || 'N/A'}</div>
                    </div>
                  </>
                )}

                {/* Achievement Fields */}
                {type.toLowerCase() === 'achievement' && (
                  <>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Award Name</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.award_name || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Awarded By</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.awarded_by || 'N/A'}</div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Level</label>
                      <div style={{ fontWeight: 600, color: '#374151' }}>{selectedDetailItem.level || 'N/A'}</div>
                    </div>
                  </>
                )}

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase' }}>Proof / Certificate</label>
                  <div style={{ marginTop: '5px' }}>
                    {selectedDetailItem.certificate_url ? (
                      <button
                        className="btn btn-primary"
                        onClick={() => window.open(selectedDetailItem.certificate_url, '_blank')}
                        style={{ fontSize: '0.85rem' }}
                      >
                        <FileText size={16} /> View Certificate
                      </button>
                    ) : (
                      <div style={{ color: '#9ca3af', fontSize: '0.9rem', fontStyle: 'italic' }}>No proof uploaded.</div>
                    )}
                  </div>
                </div>

                <div style={{ gridColumn: 'span 2', padding: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Description</label>
                  <div style={{ color: '#334155', marginTop: '4px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: '0.9rem' }}>{selectedDetailItem.description || 'No description provided.'}</div>
                </div>

                {selectedDetailItem.admin_remark && (
                  <div style={{ gridColumn: 'span 2', padding: '12px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px' }}>
                    <label style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase' }}>Admin Remark</label>
                    <div style={{ color: '#78350f', marginTop: '4px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{selectedDetailItem.admin_remark}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer" style={{ borderTop: '1px solid #f3f4f6', paddingTop: '15px' }}>
              <button className="btn btn-primary" onClick={() => setShowFullDetailModal(false)}>Got it</button>
            </div>
          </div>
        </div>
      )}

      {showAdminActionsModal && selectedItem && (
        <div
          className="modal-overlay"
          onClick={() => setShowAdminActionsModal(false)}
          style={{ backdropFilter: 'blur(4px)' }}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '480px',
              width: '95%',
              borderRadius: '20px',
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.18), 0 8px 20px rgba(0,0,0,0.08)',
              animation: 'fadeInScale 0.22s cubic-bezier(0.34,1.56,0.64,1)'
            }}
          >
            <style>{`
              @keyframes fadeInScale {
                from { opacity: 0; transform: scale(0.93) translateY(10px); }
                to   { opacity: 1; transform: scale(1) translateY(0); }
              }
            `}</style>

            {/* Header */}
            <div style={{
              padding: '22px 24px 18px',
              borderBottom: '1px solid #f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'white'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '13px' }}>
                {/* Icon — matches the outlined keyboard-key style */}
                <div style={{
                  width: '44px', height: '44px',
                  backgroundColor: 'white',
                  border: '2.5px solid #111827',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '22px', fontWeight: '600', color: '#111827',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  flexShrink: 0
                }}>A</div>
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>Admin Actions</div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>Manage approval for this contribution</div>
                </div>
              </div>
              <button
                onClick={() => setShowAdminActionsModal(false)}
                style={{
                  background: '#f3f4f6', border: 'none', borderRadius: '8px',
                  width: '30px', height: '30px', fontSize: '16px', cursor: 'pointer',
                  color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#e5e7eb'}
                onMouseLeave={e => e.currentTarget.style.background = '#f3f4f6'}
              >×</button>
            </div>

            {/* Body */}
            <div style={{ padding: '20px 24px', background: 'white' }}>

              {/* Contribution Info Card */}
              <div style={{
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '14px 16px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '3px' }}>
                  {selectedItem.title}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: '10px' }}>
                  Faculty: <span style={{ color: '#374151', fontWeight: 600 }}>{selectedItem.faculty_name}</span>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                    backgroundColor:
                      selectedItem.approval_status === 'Approved' ? '#dcfce7' :
                        selectedItem.approval_status === 'Rejected' ? '#fee2e2' : '#fef9c3',
                    color:
                      selectedItem.approval_status === 'Approved' ? '#15803d' :
                        selectedItem.approval_status === 'Rejected' ? '#b91c1c' : '#854d0e',
                    border:
                      selectedItem.approval_status === 'Approved' ? '1.5px solid #bbf7d0' :
                        selectedItem.approval_status === 'Rejected' ? '1.5px solid #fecaca' : '1.5px solid #fef08a'
                  }}
                >
                  {selectedItem.approval_status === 'Approved' ? <Check size={12} strokeWidth={4} /> :
                    selectedItem.approval_status === 'Rejected' ? <X size={12} strokeWidth={4} /> : <Clock size={12} strokeWidth={4} />}
                  {selectedItem.approval_status === 'Approved' ? 'Approved' :
                    selectedItem.approval_status === 'Rejected' ? 'Rejected' : 'Pending'}
                </span>
              </div>

              {/* Approve / Reject Buttons - Professional Premium Design */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '28px' }}>
                <button
                  onClick={handleQuickApprove}
                  disabled={selectedItem.approval_status === 'Approved'}
                  style={{
                    padding: '14px 10px',
                    borderRadius: '16px',
                    border: 'none',
                    backgroundColor: selectedItem.approval_status === 'Approved' ? '#f0fdf4' : '#10b981',
                    backgroundImage: selectedItem.approval_status === 'Approved' ? 'none' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: selectedItem.approval_status === 'Approved' ? '#16a34a' : 'white',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    letterSpacing: '0.01em',
                    cursor: selectedItem.approval_status === 'Approved' ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                    transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    boxShadow: selectedItem.approval_status === 'Approved' ? 'none' : '0 10px 20px -5px rgba(16, 185, 129, 0.4)',
                    transform: 'translateY(0)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={e => {
                    if (selectedItem.approval_status !== 'Approved') {
                      e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 15px 25px -5px rgba(16, 185, 129, 0.5)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (selectedItem.approval_status !== 'Approved') {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(16, 185, 129, 0.4)';
                    }
                  }}
                >
                  <Check size={20} strokeWidth={3} />
                  <span>{selectedItem.approval_status === 'Approved' ? 'Approved' : 'Approve'}</span>
                </button>
                <button
                  onClick={handleQuickDisapprove}
                  disabled={selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected'}
                  style={{
                    padding: '14px 10px',
                    borderRadius: '16px',
                    border: 'none',
                    backgroundColor: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? '#fff5f5' : '#ef4444',
                    backgroundImage: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'none' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? '#b91c1c' : 'white',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    letterSpacing: '0.01em',
                    cursor: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                    transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    boxShadow: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'none' : '0 10px 20px -5px rgba(239, 68, 68, 0.4)',
                    transform: 'translateY(0)',
                    opacity: selectedItem.approval_status === 'Approved' ? 0.6 : 1
                  }}
                  onMouseEnter={e => {
                    if (selectedItem.approval_status !== 'Approved' && selectedItem.approval_status !== 'Rejected') {
                      e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 15px 25px -5px rgba(239, 68, 68, 0.5)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (selectedItem.approval_status !== 'Approved' && selectedItem.approval_status !== 'Rejected') {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(239, 68, 68, 0.4)';
                    }
                  }}
                >
                  <XCircle size={20} strokeWidth={3} />
                  <span>{selectedItem.approval_status === 'Approved' ? 'Reject Locked' : selectedItem.approval_status === 'Rejected' ? 'Rejected' : 'Reject'}</span>
                </button>
              </div>

              {/* Remark Section */}
              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontWeight: 700, color: '#111827', fontSize: '0.9rem' }}>
                    Admin Remark
                  </label>
                  {editRemarkForm.remark && (
                    <span style={{
                      fontSize: '0.68rem', color: '#6366f1', backgroundColor: '#eef2ff',
                      padding: '2px 8px', borderRadius: '20px', fontWeight: 600,
                      border: '1px solid #c7d2fe'
                    }}>Editable</span>
                  )}
                </div>
                <textarea
                  rows="4"
                  value={editRemarkForm.remark}
                  onChange={e => setEditRemarkForm({ ...editRemarkForm, remark: e.target.value })}
                  placeholder="Write a remark for the faculty (optional for Approve, required for Reject)..."
                  style={{
                    width: '100%',
                    resize: 'vertical',
                    fontSize: '0.875rem',
                    lineHeight: '1.6',
                    padding: '12px 14px',
                    border: '1.5px solid #e5e7eb',
                    borderRadius: '12px',
                    outline: 'none',
                    fontFamily: 'inherit',
                    color: '#374151',
                    background: 'white',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                    wordBreak: 'break-all'
                  }}
                  onFocus={e => e.target.style.borderColor = '#6366f1'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
                <p style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '6px', marginBottom: 0 }}>
                  💡 Remark is optional when approving, but required when rejecting.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #f3f4f6',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#fafafa'
            }}>
              <button
                onClick={() => setShowAdminActionsModal(false)}
                style={{
                  padding: '9px 22px',
                  borderRadius: '10px',
                  border: '1.5px solid #e5e7eb',
                  backgroundColor: 'white',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f9fafb'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'white'}
              >Close</button>
              <button
                onClick={handleSaveRemark}
                style={{
                  padding: '11px 26px',
                  borderRadius: '14px',
                  border: 'none',
                  backgroundColor: '#0b1c2d',
                  backgroundImage: 'linear-gradient(135deg, #0b1c2d 0%, #1a3a52 100%)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  boxShadow: '0 8px 16px -4px rgba(11,28,45,0.4)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 12px 20px -4px rgba(11,28,45,0.5)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 8px 16px -4px rgba(11,28,45,0.4)';
                }}
              >
                <Check size={18} strokeWidth={2.5} />
                Submit Remark
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const NotificationsView = ({ onHighlightFaculty, fetchUnreadCount }) => {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUnread, setShowUnread] = useState(true);
  const [showRead, setShowRead] = useState(true);

  useEffect(() => {
    fetchNotifs();
  }, []);

  const fetchNotifs = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/notifications/admin");
      if (response.ok) {
        const data = await response.json();
        setNotifs(data);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRead = async (id, target) => {
    await fetch(`http://localhost:5000/api/notifications/read/${id}`, { method: "PUT" });

    if (target) {
      if (target.startsWith("faculty_manage_")) {
        // Format: faculty_manage_{facultyId}
        const facultyId = target.split("_")[2];
        onHighlightFaculty(parseInt(facultyId));

      } else if (target.startsWith("contribution_view_")) {
        // NEW 4-part format: contribution_view_{category}_{masterId}
        // e.g. contribution_view_publication_42
        const knownCategories = ["activity", "publication", "patent", "achievement"];
        const parts = target.split("_");  // ["contribution", "view", category, masterId]
        const maybeCat = parts[2] || "";
        const category = knownCategories.includes(maybeCat) ? maybeCat : "activity";
        const masterId = parts[3] || parts[2];
        onHighlightFaculty({ type: 'contribution', category, masterId: parseInt(masterId) });

      } else if (target.startsWith("contribution_")) {
        // OLD 3-part format: contribution_{category}_{masterId}
        // e.g. contribution_activity_37 or contribution_publication_5
        const knownCategories = ["activity", "publication", "patent", "achievement"];
        const parts = target.split("_");  // ["contribution", category, masterId]
        const maybeCat = parts[1] || "";
        const category = knownCategories.includes(maybeCat) ? maybeCat : "activity";
        const masterId = parts[2];
        onHighlightFaculty({ type: 'contribution', category, masterId: parseInt(masterId) });
      }
    }

    // Always refresh the notification list after any click
    await fetchNotifs();
    fetchUnreadCount && fetchUnreadCount();
  };

  const unreadNotifs = notifs.filter(n => !n.is_read);
  const readNotifs = notifs.filter(n => n.is_read);

  const NotificationItem = ({ n }) => (
    <div key={n.id} style={{
      padding: "16px 20px",
      borderRadius: "12px",
      border: "1px solid #f3f4f6",
      backgroundColor: n.is_read ? "white" : "#fffbeb",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "8px"
    }}>
      <div>
        <div style={{ fontWeight: 600, color: "#111827", marginBottom: "4px", overflowWrap: 'break-word', wordBreak: 'break-word' }}>{n.message}</div>
        <div style={{ fontSize: "0.75rem", color: "#6b7280", display: "flex", gap: "10px" }}>
          <span>{new Date(n.created_at).toLocaleDateString()}</span>
          <span>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>
      <button
        className="btn btn-secondary"
        style={{ padding: "6px 14px", fontSize: "0.8rem", whiteSpace: "nowrap" }}
        onClick={() => handleRead(n.id, n.target)}
      >
        {n.is_read ? "View Again" : "View Details"}
      </button>
    </div>
  );

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">Notification Center</h1>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Unread Section */}
        <div className="card" style={{ padding: "0" }}>
          <div
            onClick={() => setShowUnread(!showUnread)}
            style={{
              padding: "15px 20px",
              borderBottom: showUnread ? "1px solid #f3f4f6" : "none",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
              backgroundColor: "#f9fafb",
              borderTopLeftRadius: "16px",
              borderTopRightRadius: "16px"
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>
              New Notifications ({unreadNotifs.length})
            </h3>
            <span>{showUnread ? "▲" : "▼"}</span>
          </div>
          {showUnread && (
            <div style={{ padding: "15px 20px" }}>
              {loading ? <p>Loading...</p> : unreadNotifs.length === 0 ? <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px" }}>No new notifications.</p> : (
                unreadNotifs.map(n => <NotificationItem key={n.id} n={n} />)
              )}
            </div>
          )}
        </div>

        {/* Read Section */}
        <div className="card" style={{ padding: "0" }}>
          <div
            onClick={() => setShowRead(!showRead)}
            style={{
              padding: "15px 20px",
              borderBottom: showRead ? "1px solid #f3f4f6" : "none",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
              backgroundColor: "#f9fafb",
              borderTopLeftRadius: "16px",
              borderTopRightRadius: "16px"
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>
              Past Notifications ({readNotifs.length})
            </h3>
            <span>{showRead ? "▲" : "▼"}</span>
          </div>
          {showRead && (
            <div style={{ padding: "15px 20px" }}>
              {loading ? <p>Loading...</p> : readNotifs.length === 0 ? <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px" }}>No past notifications.</p> : (
                readNotifs.map(n => <NotificationItem key={n.id} n={n} />)
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const PortfoliosView = () => {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filteredPortfolios, setFilteredPortfolios] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    fetchPortfolios();
    fetchDepartments();
  }, []);

  useEffect(() => {
    filterData();
  }, [searchQuery, deptFilter, portfolios]);

  const fetchPortfolios = async () => {
    setLoading(true);
    try {
      const response = await fetch("http://localhost:5000/api/admin/portfolios");
      if (response.ok) {
        const data = await response.json();
        setPortfolios(data);
      }
    } catch (error) {
      console.error("Error fetching portfolios:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/departments");
      if (response.ok) {
        const data = await response.json();
        setDepartments(data);
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const filterData = () => {
    let filtered = portfolios;

    // Filter by Search
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.faculty_name.toLowerCase().includes(lowerQuery) ||
        p.department.toLowerCase().includes(lowerQuery)
      );
    }

    // Filter by Dept
    if (deptFilter !== "All") {
      filtered = filtered.filter(p => p.department === deptFilter);
    }

    setFilteredPortfolios(filtered);
  };

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">Faculty Portfolios</h1>
      </div>

      <div className="card" style={{ padding: '20px' }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '250px', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              type="text"
              placeholder="Search Faculty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '35px' }}
            />
          </div>

          <select
            className="form-input"
            style={{ width: 'auto', minWidth: '200px' }}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="All">All Departments</option>
            {departments.map(d => (
              <option key={d.dept_id} value={d.dept_name}>{d.dept_name}</option>
            ))}
          </select>

          <button
            className="btn btn-secondary"
            onClick={fetchPortfolios}
            title="Refresh List"
          >
            Refresh
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <p style={{ textAlign: "center", padding: "20px" }}>Loading portfolios...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Faculty Name</th>
                <th>Department</th>
                <th>Generated On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPortfolios.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#6b7280" }}>
                    No portfolios found.
                  </td>
                </tr>
              ) : (
                filteredPortfolios.map((p) => (
                  <tr key={p.portfolio_id}>
                    <td style={{ fontWeight: 500 }}>{p.faculty_name}</td>
                    <td>{p.department}</td>
                    <td>{p.generated_on}</td>
                    <td>
                      <div className="flex-row">
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="View Portfolio"
                        >
                          <Eye size={16} />
                        </a>
                        <a
                          href={p.url}
                          download
                          className="btn btn-primary"
                          style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Download Portfolio"
                        >
                          <Download size={16} />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const BadgesView = () => {
  const [badges, setBadges] = useState([]);
  const [categories, setCategories] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDept, setFilterDept] = useState("All");
  const [filterBadgeType, setFilterBadgeType] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("assign"); // "assign", "edit", "category", "edit_category"
  const [formData, setFormData] = useState({
    faculty_id: "",
    badge_type: "",
    badge_year: new Date().getFullYear(),
    remarks: "",
    new_category: "",
    new_cat_desc: "",
    category_id: null
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [badgesRes, catsRes, facultyRes, deptsRes] = await Promise.all([
        fetch("http://localhost:5000/api/badges"),
        fetch("http://localhost:5000/api/badge-categories"),
        fetch("http://localhost:5000/api/faculty"),
        fetch("http://localhost:5000/api/departments")
      ]);

      if (badgesRes.ok) setBadges(await badgesRes.json());
      if (catsRes.ok) setCategories(await catsRes.json());
      if (facultyRes.ok) setFacultyList(await facultyRes.json());
      if (deptsRes.ok) setDepartments(await deptsRes.json());
    } catch (error) {
      console.error("Error fetching badge data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBadge = async () => {
    if (modalMode === "category" || modalMode === "edit_category") {
      if (!formData.new_category.trim()) return;

      const newNameLower = formData.new_category.trim().toLowerCase();
      const newDescLower = (formData.new_cat_desc || "").trim().toLowerCase();

      // Duplicate category NAME check (case-insensitive)
      const dupName = categories.find(c => {
        const sameName = c.category_name.toLowerCase() === newNameLower;
        const isSelf = modalMode === "edit_category" && c.category_id === formData.category_id;
        return sameName && !isSelf;
      });
      if (dupName) {
        alert(`A badge category named "${dupName.category_name}" already exists. Please use a different name.`);
        return;
      }

      // Duplicate DESCRIPTION check (case-insensitive, only if description is non-empty)
      if (newDescLower) {
        const dupDesc = categories.find(c => {
          const sameDesc = (c.description || "").trim().toLowerCase() === newDescLower;
          const isSelf = modalMode === "edit_category" && c.category_id === formData.category_id;
          return sameDesc && !isSelf;
        });
        if (dupDesc) {
          alert(`This description is already used by the category "${dupDesc.category_name}". Please write a unique description.`);
          return;
        }
      }

      try {
        const url = modalMode === "edit_category"
          ? `http://localhost:5000/api/badge-categories/${formData.category_id}`
          : "http://localhost:5000/api/badge-categories";

        const res = await fetch(url, {
          method: modalMode === "edit_category" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category_name: formData.new_category, description: formData.new_cat_desc })
        });
        if (res.ok) {
          alert(modalMode === "edit_category" ? "Category updated!" : "Category added!");
          fetchData();
          setShowModal(false);
        }
      } catch (e) { alert(e.message); }
      return;
    }

    // Assign or Edit Badge
    if (!formData.faculty_id || !formData.badge_type) {
      alert("Please select faculty and badge type");
      return;
    }

    try {
      const url = modalMode === "edit" ? `http://localhost:5000/api/badges/${formData.badge_id}` : "http://localhost:5000/api/badges";
      const method = modalMode === "edit" ? "PUT" : "POST";

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        alert(modalMode === "edit" ? "Updated!" : "Assigned!");
        fetchData();
        setShowModal(false);
      }
    } catch (e) { alert(e.message); }
  };

  const handleToggleBadgeStatus = async (badge) => {
    try {
      const res = await fetch(`http://localhost:5000/api/badges/${badge.badge_id}/toggle-status`, { method: "PATCH" });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || "Failed to toggle status");
      }
    } catch (e) { alert("Error toggling status"); }
  };

  const handleToggleCategoryStatus = async (cat) => {
    try {
      const res = await fetch(`http://localhost:5000/api/badge-categories/${cat.category_id}/toggle-status`, { method: "PATCH" });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || "Failed to toggle status");
      }
    } catch (e) { alert("Error toggling status"); }
  };

  const handleDeleteBadge = async (id) => {
    if (!window.confirm("Remove this badge?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/badges/${id}`, { method: "DELETE" });
      if (res.ok) fetchData();
    } catch (e) { alert(e.message); }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm("Delete this category? It may affect existing badges.")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/badge-categories/${id}`, { method: "DELETE" });
      if (res.ok) fetchData();
    } catch (e) { alert(e.message); }
  };

  const handleRecalculate = async () => {
    if (!window.confirm("Trigger system-wide badge recalculation? This will update automated badges like Top Publisher.")) return;
    try {
      const res = await fetch("http://localhost:5000/api/badges/recalculate", { method: "POST" });
      if (res.ok) {
        alert("Badges recalculated successfully!");
        fetchData();
      }
    } catch (e) { alert(e.message); }
  };

  const filteredFaculty = selectedDept
    ? facultyList.filter(f => f.department === departments.find(d => d.dept_id === parseInt(selectedDept))?.dept_name)
    : facultyList;

  // --- Badge Details Popup ---
  const [detailsModal, setDetailsModal] = useState(null); // { facultyName, badgeType, loading, items }

  const handleBadgeTypeClick = async (b) => {
    setDetailsModal({ facultyName: b.faculty_name, department: b.department, badgeType: b.badge_type, year: b.badge_year, loading: true, items: [] });
    const fid = b.faculty_id;
    const type = (b.badge_type || "").toLowerCase();
    try {
      let items = [];
      if (type.includes("publisher") || type.includes("publication")) {
        const res = await fetch(`http://localhost:5000/api/publication/${fid}`);
        if (res.ok) {
          const data = await res.json();
          items = data.map(p => ({ label: p.title, sub: p.journal_or_conference || "", year: p.year, type: p.type_name }));
        }
      } else if (type.includes("active") || type.includes("activity")) {
        const res = await fetch(`http://localhost:5000/api/activity/${fid}`);
        if (res.ok) {
          const data = await res.json();
          items = data.map(a => ({ label: a.title, sub: a.organizer || "", year: a.year, type: a.type_name }));
        }
      } else if (type.includes("innovation") || type.includes("patent")) {
        const res = await fetch(`http://localhost:5000/api/patent/${fid}`);
        if (res.ok) {
          const data = await res.json();
          items = data.map(p => ({ label: p.title, sub: p.patent_no || "", year: p.year, type: p.type_name }));
        }
      } else {
        // For generic badges (Department Top Performer, Consistent Performer, etc.) fetch all
        const [pubRes, actRes, patRes, achRes] = await Promise.all([
          fetch(`http://localhost:5000/api/publication/${fid}`),
          fetch(`http://localhost:5000/api/activity/${fid}`),
          fetch(`http://localhost:5000/api/patent/${fid}`),
          fetch(`http://localhost:5000/api/achievement/${fid}`)
        ]);
        if (pubRes.ok) { const d = await pubRes.json(); items.push(...d.map(p => ({ label: p.title, sub: p.journal_or_conference || "", year: p.year, type: "Publication" }))); }
        if (actRes.ok) { const d = await actRes.json(); items.push(...d.map(a => ({ label: a.title, sub: a.organizer || "", year: a.year, type: "Activity" }))); }
        if (patRes.ok) { const d = await patRes.json(); items.push(...d.map(p => ({ label: p.title, sub: p.patent_no || "", year: p.year, type: "Patent" }))); }
        if (achRes.ok) { const d = await achRes.json(); items.push(...d.map(a => ({ label: a.title, sub: a.awarded_by || "", year: a.year, type: "Achievement" }))); }
        items.sort((a, b) => b.year - a.year);
      }
      setDetailsModal(prev => ({ ...prev, loading: false, items }));
    } catch (e) {
      setDetailsModal(prev => ({ ...prev, loading: false, items: [] }));
    }
  };

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">Achievement Badges</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={handleRecalculate}>
            <Clock size={18} /> Recalculate
          </button>
          <button className="btn btn-secondary" onClick={() => {
            setModalMode("category");
            setFormData({ new_category: "", new_cat_desc: "" });
            setShowModal(true);
          }}>
            <Plus size={18} /> Add Category
          </button>
          <button className="btn btn-primary" onClick={() => {
            setModalMode("assign");
            setSelectedDept("");
            setFormData({ faculty_id: "", badge_type: categories[0]?.category_name || "", badge_year: new Date().getFullYear(), remarks: "" });
            setShowModal(true);
          }}>
            <Award size={18} /> Assign Badge
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        <div className="card">
          <h3 style={{ padding: '20px', margin: 0, borderBottom: '1px solid #e5e7eb' }}>Assigned Badges</h3>

          {/* Filter Bar */}
          <div style={{ padding: '15px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', backgroundColor: '#fafafa' }}>
            {/* Search */}
            <div style={{ flex: 1, minWidth: '180px', position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Search faculty or dept..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '34px', fontSize: '0.85rem' }}
              />
            </div>
            {/* Dept Filter */}
            <select
              className="form-input"
              style={{ width: 'auto', minWidth: '160px', fontSize: '0.85rem' }}
              value={filterDept}
              onChange={e => setFilterDept(e.target.value)}
            >
              <option value="All">All Departments</option>
              {departments.map(d => <option key={d.dept_id} value={d.dept_name}>{d.dept_name}</option>)}
            </select>
            {/* Badge Type Filter */}
            <select
              className="form-input"
              style={{ width: 'auto', minWidth: '160px', fontSize: '0.85rem' }}
              value={filterBadgeType}
              onChange={e => setFilterBadgeType(e.target.value)}
            >
              <option value="All">All Badge Types</option>
              {categories.map(c => <option key={c.category_id} value={c.category_name}>{c.category_name}</option>)}
            </select>
            {/* Clear */}
            {(searchQuery || filterDept !== "All" || filterBadgeType !== "All") && (
              <button
                className="btn btn-secondary"
                style={{ fontSize: '0.8rem', padding: '7px 14px', whiteSpace: 'nowrap' }}
                onClick={() => { setSearchQuery(""); setFilterDept("All"); setFilterBadgeType("All"); }}
              >
                Clear Filters
              </button>
            )}
          </div>

          {loading ? <p style={{ padding: '20px', textAlign: 'center' }}>Loading...</p> : (() => {
            const q = searchQuery.toLowerCase();
            const displayBadges = badges.filter(b => {
              const matchSearch = !q || b.faculty_name.toLowerCase().includes(q) || (b.department || "").toLowerCase().includes(q);
              const matchDept = filterDept === "All" || b.department === filterDept;
              const matchType = filterBadgeType === "All" || b.badge_type === filterBadgeType;
              return matchSearch && matchDept && matchType;
            });
            return (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Faculty</th>
                    <th>Department</th>
                    <th>Badge Type</th>
                    <th>Year</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayBadges.length === 0
                    ? <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#9ca3af' }}>No badges match your filters.</td></tr>
                    : displayBadges.map(b => {
                      const category = categories.find(c => c.category_name === b.badge_type);
                      const isCategoryInactive = category && category.is_active === false;

                      return (
                        <tr key={b.badge_id}>
                          <td style={{ fontWeight: 600, color: isCategoryInactive ? '#9ca3af' : 'inherit' }}>{b.faculty_name}</td>
                          <td style={{ color: isCategoryInactive ? '#9ca3af' : '#4b5563' }}>{b.department}</td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <span
                                style={{
                                  padding: '4px 12px',
                                  background: isCategoryInactive ? '#f3f4f6' : '#fef3c7',
                                  color: isCategoryInactive ? '#9ca3af' : '#92400e',
                                  borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, textAlign: 'center',
                                  cursor: 'pointer', textDecoration: 'underline dotted',
                                  opacity: isCategoryInactive ? 0.7 : 1
                                }}
                                title={isCategoryInactive ? "Category is disabled" : "Click to see contribution details"}
                                onClick={() => handleBadgeTypeClick(b)}
                              >
                                {b.badge_type}
                              </span>
                              {isCategoryInactive && (
                                <span style={{ fontSize: '0.6rem', color: '#ef4444', fontWeight: 800, textAlign: 'center', textTransform: 'uppercase' }}>
                                  (Category Disabled)
                                </span>
                              )}
                              {b.is_manual && !isCategoryInactive && (
                                <span style={{ fontSize: '0.65rem', color: '#6b7280', textAlign: 'center', fontStyle: 'italic' }}>
                                  (Manual Assign)
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ color: isCategoryInactive ? '#9ca3af' : 'inherit' }}>{b.badge_year}</td>
                          <td>
                            <div className="flex-row">
                              <button className="btn btn-secondary" style={{ padding: '6px' }} onClick={() => {
                                setModalMode("edit");
                                setFormData({ ...b });
                                setShowModal(true);
                              }} title="Edit Badge"><Edit size={14} /></button>

                              <select
                                value={isCategoryInactive ? 'Inactive' : (b.is_active !== false ? 'Active' : 'Inactive')}
                                disabled={isCategoryInactive}
                                onChange={() => handleToggleBadgeStatus(b)}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '12px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  border: '1px solid',
                                  cursor: isCategoryInactive ? 'not-allowed' : 'pointer',
                                  outline: 'none',
                                  appearance: 'auto',
                                  backgroundColor: (isCategoryInactive || b.is_active === false) ? '#fef2f2' : '#ecfdf5',
                                  color: (isCategoryInactive || b.is_active === false) ? '#991b1b' : '#065f46',
                                  borderColor: (isCategoryInactive || b.is_active === false) ? '#fecaca' : '#a7f3d0',
                                  opacity: isCategoryInactive ? 0.6 : 1
                                }}
                                title={isCategoryInactive ? "Cannot toggle while category is disabled" : "Toggle badge visibility"}
                              >
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  }
                </tbody>
              </table>
            );
          })()}
        </div>

        <div className="card">
          <h3 style={{ padding: '20px', margin: 0, borderBottom: '1px solid #e5e7eb' }}>Badge Categories</h3>
          <div style={{ padding: '20px' }}>
            {categories.length === 0 ? <p style={{ color: '#6b7280' }}>No categories created.</p> : (
              categories.map(c => (
                <div key={c.category_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#1f2937' }}>{c.category_name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{c.description}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button className="btn btn-secondary" style={{ padding: '5px' }} onClick={() => {
                      setModalMode("edit_category");
                      setFormData({ ...formData, category_id: c.category_id, new_category: c.category_name, new_cat_desc: c.description });
                      setShowModal(true);
                    }} title="Edit Category"><Edit size={12} /></button>

                    <select
                      value={c.is_active !== false ? 'Active' : 'Inactive'}
                      onChange={() => handleToggleCategoryStatus(c)}
                      style={{
                        padding: '3px 6px',
                        borderRadius: '10px',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        border: '1px solid',
                        cursor: 'pointer',
                        outline: 'none',
                        appearance: 'auto',
                        backgroundColor: c.is_active !== false ? '#ecfdf5' : '#fef2f2',
                        color: c.is_active !== false ? '#065f46' : '#991b1b',
                        borderColor: c.is_active !== false ? '#a7f3d0' : '#fecaca',
                      }}
                      title="Toggle category visibility"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalMode === "category" ? "Add Badge Category" :
                  modalMode === "edit_category" ? "Edit Badge Category" :
                    modalMode === "edit" ? "Edit Badge" : "Assign Achievement Badge"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "#6b7280" }}
              >
                ×
              </button>
            </div>
            <div className="form-body">
              {modalMode === "category" || modalMode === "edit_category" ? (
                <>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Category Name</label>
                    <input className="form-input" placeholder="e.g. Research Excellence" value={formData.new_category} onChange={e => setFormData({ ...formData, new_category: e.target.value })} />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Description</label>
                    <textarea className="form-input" style={{ height: '80px' }} value={formData.new_cat_desc} onChange={e => setFormData({ ...formData, new_cat_desc: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  {modalMode === "assign" && (
                    <div style={{ marginBottom: '15px' }}>
                      <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Select Department</label>
                      <select className="form-input" value={selectedDept} onChange={e => setSelectedDept(e.target.value)}>
                        <option value="">-- All Departments --</option>
                        {departments.map(d => <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>)}
                      </select>
                    </div>
                  )}
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Select Faculty</label>
                    <select className="form-input" value={formData.faculty_id} onChange={e => setFormData({ ...formData, faculty_id: e.target.value })} disabled={modalMode === "edit"}>
                      <option value="">-- Choose Faculty --</option>
                      {filteredFaculty.map(f => <option key={f.id} value={f.id}>{f.name} ({f.designation})</option>)}
                    </select>
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Badge Type</label>
                    <select className="form-input" value={formData.badge_type} onChange={e => setFormData({ ...formData, badge_type: e.target.value })}>
                      <option value="">-- Choose Category --</option>
                      {categories.map(c => (
                        <option key={c.category_id} value={c.category_name} disabled={c.is_active === false}>
                          {c.category_name} {c.is_active === false ? "(Inactive)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Year</label>
                    <input type="number" className="form-input" value={formData.badge_year} onChange={e => setFormData({ ...formData, badge_year: e.target.value })} />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>Remarks</label>
                    <input className="form-input" value={formData.remarks} onChange={e => setFormData({ ...formData, remarks: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveBadge}>
                {modalMode === "category" ? "Add Category" : "Save Badge"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Badge Details Popup */}
      {detailsModal && (
        <div className="modal-overlay" onClick={() => setDetailsModal(null)} style={{ zIndex: 9999 }}>
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '620px', width: '90%', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}
          >
            <div className="modal-header" style={{ borderBottom: '1px solid #e5e7eb' }}>
              <div>
                <h2 className="modal-title" style={{ marginBottom: '2px' }}>🏅 {detailsModal.badgeType}</h2>
                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                  {detailsModal.facultyName} &nbsp;·&nbsp; {detailsModal.department} &nbsp;·&nbsp; {detailsModal.year}
                </div>
              </div>
              <button onClick={() => setDetailsModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: '#6b7280' }}>×</button>
            </div>

            <div style={{ overflowY: 'auto', padding: '20px', flex: 1 }}>
              {detailsModal.loading ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#6b7280' }}>⏳ Loading contributions...</div>
              ) : detailsModal.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#9ca3af' }}>No contributions found for this badge type.</div>
              ) : (
                <>
                  <div style={{
                    background: 'linear-gradient(135deg, #0b1c2d, #1a3a52)',
                    borderRadius: '12px', padding: '16px 20px', marginBottom: '20px',
                    color: 'white', display: 'flex', alignItems: 'center', gap: '16px'
                  }}>
                    <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>📊</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Contributions</div>
                      <div style={{ fontSize: '2rem', fontWeight: 800 }}>{detailsModal.items.length}</div>
                    </div>
                    <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Badge Earned</div>
                      <div style={{ fontSize: '1rem', fontWeight: 700 }}>{detailsModal.badgeType}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {detailsModal.items.map((item, idx) => (
                      <div key={idx} style={{
                        padding: '14px 16px', borderRadius: '10px',
                        border: '1px solid #e5e7eb', backgroundColor: '#fafafa',
                        display: 'flex', gap: '14px', alignItems: 'flex-start'
                      }}>
                        <div style={{
                          minWidth: '28px', height: '28px', borderRadius: '50%',
                          background: '#0b1c2d', color: 'white',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.75rem', fontWeight: 700, flexShrink: 0
                        }}>{idx + 1}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.9rem', marginBottom: '4px' }}>{item.label}</div>
                          {item.sub && <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: '6px' }}>{item.sub}</div>}
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ padding: '2px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 600, background: '#e0f2fe', color: '#0369a1' }}>{item.type}</span>
                            <span style={{ padding: '2px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 600, background: '#f0fdf4', color: '#166534' }}>{item.year}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailsModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminDashboard = () => {
  const [activeView, setActiveView] = useState('dashboard');
  const [expandedMenus, setExpandedMenus] = useState({});
  const [contributionTypes, setContributionTypes] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchParams, setSearchParams] = useState({});

  const navigate = require("react-router-dom").useNavigate();

  useEffect(() => {
    fetchContributionTypes();
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Polling every 30s
    return () => clearInterval(interval);
  }, []);

  // Refresh contribution types when view changes to ensure menu is up to date
  useEffect(() => {
    if (activeView === 'contribution-types') {
      fetchContributionTypes();
    }
  }, [activeView]);

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/notifications/count/admin");
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.count);
      }
    } catch (error) {
      console.error("Error unread count:", error);
    }
  };

  const handleHighlightFaculty = (target) => {
    if (typeof target === 'number') {
      setActiveView("faculty");
      setSearchParams({ highlightId: target });
    } else if (typeof target === 'object' && target.type === 'contribution') {
      // Handle contribution navigation: { type: 'contribution', category: 'publication', masterId: 123 }
      setActiveView(`cat-${target.category}`);
      setSearchParams({ highlightId: target.masterId });
    } else if (typeof target === 'string' && target.startsWith("/admin/contributions/")) {
      const remaining = target.split("/admin/contributions/")[1];
      const parts = remaining.split("?");
      const view = parts[0];
      const params = new URLSearchParams(parts[1] || "");
      const id = params.get("id");

      setActiveView(`cat-${view}`);
      setSearchParams({ highlightId: id });
    }
    fetchUnreadCount();
  };

  const fetchContributionTypes = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/contribution-types");
      if (response.ok) {
        const data = await response.json();
        setContributionTypes(data);
      }
    } catch (error) {
      console.error("Error fetching contribution types:", error);
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Home size={20} /> },
    { id: 'departments', label: 'Departments', icon: <Building2 size={20} /> },
    { id: 'faculty', label: 'Faculty', icon: <Users size={20} /> },
    { id: 'contribution-types', label: 'Contribution Types', icon: <Layers size={20} /> },
    {
      id: 'contributions',
      label: 'View Contributions',
      icon: <FileText size={20} />,
      subItems: Array.from(new Set(contributionTypes.map(t => t.category))).map(category => ({
        id: `cat-${category.toLowerCase()}`,
        label: category,
        icon: category === "Activity" ? <FileText size={18} /> :
          category === "Publication" ? <BookOpen size={18} /> :
            category === "Patent" ? <Award size={18} /> : <Layers size={18} />,
        subItems: contributionTypes
          .filter(t => t.category === category)
          .map(t => ({ id: `${category.toLowerCase()}-${t.name.toLowerCase()}`, label: t.name }))
      }))
    },
    { id: 'portfolios', label: 'Portfolios', icon: <BookOpen size={20} /> },
    { id: 'badges', label: 'Achievement Badge', icon: <Award size={20} /> },
    { id: 'timeline', label: 'Timeline Management', icon: <Clock size={20} /> },
    { id: 'report', label: 'Report', icon: <PieChart size={20} /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: (
        <div style={{ position: 'relative' }}>
          <Bell size={20} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-8px',
              right: '-8px',
              backgroundColor: '#ef4444',
              color: 'white',
              fontSize: '10px',
              fontWeight: 'bold',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #0b1c2d'
            }}>
              {unreadCount}
            </span>
          )}
        </div>
      )
    }
  ];

  const renderContent = () => {
    switch (true) {
      case activeView === 'dashboard':
        return <DashboardOverview />;
      case activeView === 'departments':
        return <DepartmentsView />;
      case activeView === 'faculty':
        return <FacultyView highlightId={searchParams.highlightId} onHighlightDone={() => setSearchParams({})} />;
      case activeView === 'contribution-types':
        return <ContributionTypesView onTypeChange={fetchContributionTypes} />;
      case activeView === 'portfolios':
        return <PortfoliosView />;
      case activeView === 'badges':
        return <BadgesView />;
      case activeView === 'notifications':
        return <NotificationsView onHighlightFaculty={handleHighlightFaculty} fetchUnreadCount={fetchUnreadCount} />;
      case activeView === 'timeline':
        return <TimelineAdminView />;
      case activeView === 'report':
        return <AdminReport />;
      case activeView.startsWith('cat-') || activeView.includes('-'):
        // Handle both category clicks (cat-publication) and subtype clicks (publication-article)
        // Extract category dynamically instead of using restricted regex
        let displayType = "Activity";
        if (activeView.startsWith('cat-')) {
          displayType = activeView.split('cat-')[1];
        } else if (activeView.includes('-')) {
          displayType = activeView.split('-')[0];
        }

        // Capitalize first letter
        displayType = displayType.charAt(0).toUpperCase() + displayType.slice(1);

        let subType = null;
        if (!activeView.startsWith('cat-')) {
          // It's a subtype click, e.g. "activity-seminar"
          const contributionsMenu = menuItems.find(m => m.id === 'contributions');
          if (contributionsMenu) {
            const catMenu = contributionsMenu.subItems.find(s => s.id === `cat-${displayType.toLowerCase()}`);
            if (catMenu) {
              const subItem = catMenu.subItems.find(si => si.id === activeView);
              if (subItem) subType = subItem.label;
            }
          }
        }
        return <ContributionView
          type={displayType}
          subType={subType}
          highlightId={searchParams.highlightId}
          onHighlightDone={() => setSearchParams({})}
          contributionTypes={contributionTypes}
        />;
      default:
        return <DashboardOverview />;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const getMenuPath = (items, targetId) => {
    for (let item of items) {
      if (item.id === targetId) return [item.id];
      if (item.subItems && item.subItems.length > 0) {
        const subPath = getMenuPath(item.subItems, targetId);
        if (subPath) return [item.id, ...subPath];
      }
    }
    return null;
  };

  const handleMenuClick = (viewId, hasSubmenu) => {
    const path = getMenuPath(menuItems, viewId);
    if (!hasSubmenu) {
      setActiveView(viewId);
      if (path) {
        setExpandedMenus(prev => {
          const newExpanded = {};
          path.forEach(id => newExpanded[id] = true);
          return newExpanded;
        });
      }
    } else {
      setExpandedMenus(prev => {
        const newExpanded = {};
        if (prev[viewId]) {
          if (path) {
            path.forEach(id => {
              if (id !== viewId) newExpanded[id] = true;
            });
          }
        } else {
          if (path) {
            path.forEach(id => newExpanded[id] = true);
          }
        }
        return newExpanded;
      });
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <div style={{ width: 32, height: 32, background: '#facc15', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b1c2d', fontWeight: 'bold' }}>F</div>
            FRAMES
          </div>
        </div>

        <div className="nav-menu">
          {menuItems.map(item => (
            <MenuItem
              key={item.id}
              item={item}
              activeView={activeView}
              expandedMenus={expandedMenus}
              onClick={handleMenuClick}
              depth={0}
            />
          ))}
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 20 }}>
          <div
            className="nav-item"
            style={{ color: '#ef4444' }}
            onClick={handleLogout}
          >
            <div className="nav-item-content">
              <LogOut size={20} />
              <span>Logout</span>
            </div>
          </div>
        </div>
      </div>

      <div className="main-content">
        {renderContent()}
      </div>
    </div>
  );
};

const TimelineAdminView = () => {
  const [facultyList, setFacultyList] = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFaculty();
  }, []);

  const fetchFaculty = async () => {
    const res = await fetch("http://localhost:5000/api/faculty");
    if (res.ok) setFacultyList(await res.json());
    setLoading(false);
  };

  if (selectedFaculty) {
    return (
      <div className="fade-in">
        <button className="btn btn-secondary" onClick={() => setSelectedFaculty(null)} style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ArrowLeft size={16} /> Back to Faculty List
        </button>
        <TimelineManagementView facultyId={selectedFaculty.id} facultyName={selectedFaculty.name} />
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">Journey Timeline Management</h1>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Faculty Name</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {facultyList.map(f => (
              <tr key={f.id}>
                <td style={{ fontWeight: 600 }}>{f.name}</td>
                <td>{f.department}</td>
                <td>{f.designation}</td>
                <td>
                  <button className="btn btn-secondary" onClick={() => setSelectedFaculty(f)} style={{ padding: '6px 10px' }} title="View Timeline">
                    <Eye size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const TimelineManagementView = ({ facultyId, facultyName }) => {
  const [entries, setEntries] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [currentEntry, setCurrentEntry] = useState(null);
  const [form, setForm] = useState({ year: new Date().getFullYear(), event_title: "", description: "", category: "Milestone" });

  // Admin Actions Modal State
  const [showAdminActionsModal, setShowAdminActionsModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editRemarkForm, setEditRemarkForm] = useState({
    timeline_id: null,
    title: "",
    remark: "",
    approval_status: "Approved"
  });
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailItem, setDetailItem] = useState(null);

  // Filtering and Sorting States
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterActive, setFilterActive] = useState("All");
  const [sortOrder, setSortOrder] = useState("desc"); // "desc" (Newest first) or "asc" (Oldest first)

  useEffect(() => {
    fetchEntries();
  }, [facultyId]);

  const fetchEntries = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/timeline/${facultyId}`);
      if (res.ok) setEntries(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    if (!form.year || !form.event_title) return alert("Year and Title are required");
    try {
      const method = modalMode === "add" ? "POST" : "PUT";
      const url = modalMode === "add" ? `http://localhost:5000/api/timeline` : `http://localhost:5000/api/timeline/${currentEntry.timeline_id}`;
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, faculty_id: facultyId })
      });
      if (res.ok) {
        setShowModal(false);
        fetchEntries();
      }
    } catch (e) {
      alert("Error saving");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this milestone?")) {
      await fetch(`http://localhost:5000/api/timeline/${id}`, { method: "DELETE" });
      fetchEntries();
    }
  };

  const openAdminActionsModal = (item) => {
    setSelectedItem(item);
    setEditRemarkForm({
      timeline_id: item.timeline_id,
      title: item.event_title,
      remark: item.admin_remark || "",
      approval_status: item.approval_status || "Rejected"
    });
    setShowAdminActionsModal(true);
  };

  const handleQuickApprove = async () => {
    const confirmed = window.confirm("Are you sure you want to approve this timeline event? Once approved, it cannot be rejected later.");
    if (!confirmed) return;

    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeline_id: selectedItem.timeline_id,
          status: "Approved",
          remark: editRemarkForm.remark
        })
      });
      if (response.ok) {
        setShowAdminActionsModal(false);
        fetchEntries();
      }
    } catch (error) {
      console.error("Error approving:", error);
    }
  };

  const handleQuickDisapprove = async () => {
    if (!editRemarkForm.remark.trim()) {
      alert("Please enter a remark before rejecting.");
      return;
    }
    // Prevent rejecting if already approved
    if (selectedItem.approval_status === 'Approved') {
      alert("Cannot reject an already approved timeline event.");
      return;
    }
    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeline_id: selectedItem.timeline_id,
          status: "Rejected",
          remark: editRemarkForm.remark
        })
      });
      if (response.ok) {
        setShowAdminActionsModal(false);
        fetchEntries();
      }
    } catch (error) {
      console.error("Error rejecting:", error);
    }
  };

  const handleSaveRemark = async () => {
    // If setting to approved, ask for confirmation
    if (editRemarkForm.approval_status === 'Approved' && (!selectedItem || selectedItem.approval_status !== 'Approved')) {
      const confirmed = window.confirm("Are you sure you want to approve this timeline event? Once approved, it cannot be rejected later.");
      if (!confirmed) return;
    }
    try {
      const response = await fetch("http://localhost:5000/api/admin/approve-timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeline_id: editRemarkForm.timeline_id,
          remark: editRemarkForm.remark,
          status: editRemarkForm.approval_status
        })
      });

      if (response.ok) {
        setShowAdminActionsModal(false);
        fetchEntries();
      } else {
        alert("Failed to save remark");
      }
    } catch (error) {
      console.error("Error saving remark:", error);
      alert("Error saving remark");
    }
  };

  const handleToggleTimelineStatus = async (item) => {
    try {
      const res = await fetch(`http://localhost:5000/api/timeline/${item.timeline_id}/toggle-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: 'admin' })
      });
      if (res.ok) {
        fetchEntries();
      } else {
        const err = await res.json();
        alert(err.message || "Failed to update status");
      }
    } catch (error) {
      alert("Error updating status");
    }
  };

  const filteredEntries = entries
    .filter(e => {
      const categoryMatch = filterCategory === "All" || e.category === filterCategory;
      const statusMatch = filterStatus === "All" || (e.approval_status || 'Pending') === filterStatus;
      const activeMatch = filterActive === "All" ||
        (filterActive === "Active" && e.is_active !== false) ||
        (filterActive === "Inactive" && e.is_active === false) ||
        (filterActive === "Requested" && e.activation_requested === true);
      return categoryMatch && statusMatch && activeMatch;
    })
    .sort((a, b) => {
      if (sortOrder === "asc") return a.year - b.year;
      return b.year - a.year;
    });

  return (
    <div className="fade-in">
      <div className="content-header" style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>Timeline for {facultyName}</h2>
        <button className="btn btn-primary" onClick={() => { setModalMode("add"); setForm({ year: new Date().getFullYear(), event_title: "", description: "", category: "Milestone" }); setShowModal(true); }}>
          <Plus size={18} /> Add Milestone
        </button>
      </div>

      {/* Filter and Sort Controls */}
      <div className="card" style={{ padding: "20px", marginBottom: "20px", display: "flex", flexWrap: "wrap", gap: "15px", alignItems: "center", background: "#f8fafc" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Search size={16} color="#64748b" />
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Filters:</span>
        </div>

        <select
          className="form-input"
          style={{ width: "auto", minWidth: "150px", margin: 0, padding: "8px 12px" }}
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="All">All categories</option>
          <option value="Education">Education</option>
          <option value="Career">Career</option>
          <option value="Milestone">Milestone</option>
        </select>

        <select
          className="form-input"
          style={{ width: "auto", minWidth: "150px", margin: 0, padding: "8px 12px" }}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="All">All statuses</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          <option value="Pending">Pending</option>
        </select>

        <select
          className="form-input"
          style={{ width: "auto", minWidth: "150px", margin: 0, padding: "8px 12px" }}
          value={filterActive}
          onChange={(e) => setFilterActive(e.target.value)}
        >
          <option value="All">All Visibility</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Requested">Activation Requested</option>
        </select>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#475569" }}>SORT:</span>
          <button
            className="btn btn-secondary"
            style={{ padding: "8px 15px", display: "flex", alignItems: "center", gap: "5px", fontSize: "0.85rem" }}
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          >
            <Clock size={16} /> {sortOrder === "asc" ? "Oldest First" : "Newest First"}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: "0" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Milestone Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredEntries.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>No records match your filters.</td></tr>
            ) : filteredEntries.map((e) => (
              <tr key={e.timeline_id}>
                <td style={{ fontWeight: 700 }}>{e.year}</td>
                <td style={{ fontWeight: 600 }}>
                  {e.event_title}
                  {e.is_active === false && (
                    <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#ef4444', fontWeight: 700, padding: '2px 6px', backgroundColor: '#fee2e2', borderRadius: '4px', textTransform: 'uppercase' }}>DISABLED</span>
                  )}
                  {e.activation_requested && (
                    <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#1e40af', fontWeight: 700, padding: '2px 6px', backgroundColor: '#dbeafe', borderRadius: '4px', textTransform: 'uppercase' }}>ACTIVATION REQUESTED</span>
                  )}
                </td>
                <td><span style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  backgroundColor: e.category === 'Education' ? '#eff6ff' : e.category === 'Career' ? '#f0fdf4' : '#fff7ed',
                  color: e.category === 'Education' ? '#2563eb' : e.category === 'Career' ? '#166534' : '#9a3412'
                }}>{e.category}</span></td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span className={`badge ${e.approval_status === 'Approved' ? 'badge-green' : e.approval_status === 'Rejected' ? 'badge-red' : 'badge-yellow'}`}>
                      {e.approval_status || 'Pending'}
                    </span>
                    {e.admin_remark && <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>Note: {e.admin_remark}</span>}
                  </div>
                </td>
                <td>
                  <div className="flex-row">
                    <button
                      className="btn btn-secondary"
                      title="Admin Actions"
                      onClick={() => openAdminActionsModal(e)}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#111827',
                        border: '2px solid #111827',
                        borderRadius: '8px',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.backgroundColor = '#111827';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.backgroundColor = 'white';
                        e.currentTarget.style.color = '#111827';
                      }}
                    >
                      A
                    </button>

                    <button
                      className="btn btn-secondary"
                      title="View Details"
                      onClick={() => {
                        setDetailItem(e);
                        setShowDetailModal(true);
                      }}
                      style={{
                        padding: '6px',
                        color: '#6366f1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Eye size={16} />
                    </button>

                    {(e.approval_status === 'Approved' || e.approval_status === 'Rejected') && (
                      <>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '6px' }}
                          onClick={() => { setModalMode("edit"); setCurrentEntry(e); setForm({ ...e }); setShowModal(true); }}
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <select
                          value={e.is_active !== false ? 'Active' : (e.activation_requested ? 'Requested' : 'Inactive')}
                          onChange={(e_val) => {
                            const val = e_val.target.value;
                            const isActive = e.is_active !== false;
                            if (val === 'Active' && !isActive) {
                              handleToggleTimelineStatus(e);
                            } else if (val === 'Inactive' && isActive) {
                              handleToggleTimelineStatus(e);
                            }
                          }}
                          style={{
                            padding: '4px',
                            borderRadius: '4px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            border: '1px solid',
                            cursor: 'pointer',
                            outline: 'none',
                            appearance: 'auto',
                            backgroundColor: e.is_active !== false ? '#ecfdf5' : (e.activation_requested ? '#eff6ff' : '#fef2f2'),
                            color: e.is_active !== false ? '#065f46' : (e.activation_requested ? '#1e40af' : '#991b1b'),
                            borderColor: e.is_active !== false ? '#a7f3d0' : (e.activation_requested ? '#bfdbfe' : '#fecaca'),
                          }}
                          title={e.activation_requested ? "Faculty requested activation" : "Toggle public visibility"}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          {e.activation_requested && <option value="Requested">Requested</option>}
                        </select>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ width: "500px" }}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === "add" ? "Add Milestone" : "Edit Milestone"}</h2>
              <button onClick={() => setShowModal(false)} className="close-btn">×</button>
            </div>
            <div className="form-body">
              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#374151" }}>Year</label>
                <input type="number" className="form-input" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#374151" }}>Title</label>
                <input className="form-input" value={form.event_title} onChange={e => setForm({ ...form, event_title: e.target.value })} placeholder="Ex: Career Start" />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#374151" }}>Category</label>
                <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="Milestone">Milestone</option>
                  <option value="Education">Education</option>
                  <option value="Career">Career</option>
                </select>
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#374151" }}>Description</label>
                <textarea className="form-input" rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Details about this milestone..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save Milestone</button>
            </div>
          </div>
        </div>
      )}

      {showAdminActionsModal && selectedItem && (
        <div
          className="modal-overlay"
          onClick={() => setShowAdminActionsModal(false)}
          style={{ backdropFilter: 'blur(4px)' }}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '480px',
              width: '95%',
              borderRadius: '20px',
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.18), 0 8px 20px rgba(0,0,0,0.08)',
              animation: 'fadeInScale 0.22s cubic-bezier(0.34,1.56,0.64,1)'
            }}
          >
            <style>{`
              @keyframes fadeInScale {
                from { opacity: 0; transform: scale(0.93) translateY(10px); }
                to   { opacity: 1; transform: scale(1) translateY(0); }
              }
            `}</style>

            <div style={{
              padding: '22px 24px 18px',
              borderBottom: '1px solid #f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'white'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '13px' }}>
                <div style={{
                  width: '44px', height: '44px',
                  backgroundColor: 'white',
                  border: '2.5px solid #111827',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '22px', fontWeight: '600', color: '#111827',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  flexShrink: 0
                }}>A</div>
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>Admin Actions</div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '2px' }}>Manage approval for this timeline event</div>
                </div>
              </div>
              <button
                onClick={() => setShowAdminActionsModal(false)}
                style={{
                  background: '#f3f4f6', border: 'none', borderRadius: '8px',
                  width: '30px', height: '30px', fontSize: '16px', cursor: 'pointer',
                  color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.15s'
                }}
              >×</button>
            </div>

            <div style={{ padding: '20px 24px', background: 'white' }}>
              <div style={{
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '14px 16px',
                marginBottom: '20px'
              }}>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '3px' }}>
                  {selectedItem.event_title}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: '10px' }}>
                  Category: <span style={{ color: '#374151', fontWeight: 600 }}>{selectedItem.category}</span> | Year: <span style={{ color: '#374151', fontWeight: 600 }}>{selectedItem.year}</span>
                </div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                    backgroundColor:
                      selectedItem.approval_status === 'Approved' ? '#dcfce7' :
                        selectedItem.approval_status === 'Rejected' ? '#fee2e2' : '#fef9c3',
                    color:
                      selectedItem.approval_status === 'Approved' ? '#15803d' :
                        selectedItem.approval_status === 'Rejected' ? '#b91c1c' : '#854d0e',
                    border:
                      selectedItem.approval_status === 'Approved' ? '1px solid #bbf7d0' :
                        selectedItem.approval_status === 'Rejected' ? '1px solid #fecaca' : '1px solid #fef08a'
                  }}
                >
                  {selectedItem.approval_status === 'Approved' ? <Check size={12} strokeWidth={4} /> :
                    selectedItem.approval_status === 'Rejected' ? <X size={12} strokeWidth={4} /> : <Clock size={12} strokeWidth={4} />}
                  {selectedItem.approval_status === 'Approved' ? 'Approved' :
                    selectedItem.approval_status === 'Rejected' ? 'Rejected' : 'Pending'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '28px' }}>
                <button
                  onClick={handleQuickApprove}
                  disabled={selectedItem.approval_status === 'Approved'}
                  style={{
                    padding: '14px 10px',
                    borderRadius: '16px',
                    border: 'none',
                    backgroundColor: selectedItem.approval_status === 'Approved' ? '#f0fdf4' : '#10b981',
                    backgroundImage: selectedItem.approval_status === 'Approved' ? 'none' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: selectedItem.approval_status === 'Approved' ? '#16a34a' : 'white',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    letterSpacing: '0.01em',
                    cursor: selectedItem.approval_status === 'Approved' ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                    transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    boxShadow: selectedItem.approval_status === 'Approved' ? 'none' : '0 10px 20px -5px rgba(16, 185, 129, 0.4)',
                    transform: 'translateY(0)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={e => {
                    if (selectedItem.approval_status !== 'Approved') {
                      e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 15px 25px -5px rgba(16, 185, 129, 0.5)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (selectedItem.approval_status !== 'Approved') {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(16, 185, 129, 0.4)';
                    }
                  }}
                >
                  <Check size={20} strokeWidth={3} />
                  <span>{selectedItem.approval_status === 'Approved' ? 'Approved' : 'Approve'}</span>
                </button>

                <button
                  onClick={handleQuickDisapprove}
                  disabled={selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected'}
                  style={{
                    padding: '14px 10px',
                    borderRadius: '16px',
                    border: 'none',
                    backgroundColor: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? '#fff5f5' : '#ef4444',
                    backgroundImage: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'none' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? '#b91c1c' : 'white',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    letterSpacing: '0.01em',
                    cursor: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                    transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    boxShadow: (selectedItem.approval_status === 'Approved' || selectedItem.approval_status === 'Rejected') ? 'none' : '0 10px 20px -5px rgba(239, 68, 68, 0.4)',
                    transform: 'translateY(0)',
                  }}
                  onMouseEnter={e => {
                    if (selectedItem.approval_status !== 'Approved' && selectedItem.approval_status !== 'Rejected') {
                      e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
                      e.currentTarget.style.boxShadow = '0 15px 25px -5px rgba(239, 68, 68, 0.5)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (selectedItem.approval_status !== 'Approved' && selectedItem.approval_status !== 'Rejected') {
                      e.currentTarget.style.transform = 'translateY(0) scale(1)';
                      e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(239, 68, 68, 0.4)';
                    }
                  }}
                >
                  <XCircle size={20} strokeWidth={3} />
                  <span>{selectedItem.approval_status === 'Approved' ? 'Reject Locked' : selectedItem.approval_status === 'Rejected' ? 'Rejected' : 'Reject'}</span>
                </button>
              </div>

              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontWeight: 700, color: '#111827', fontSize: '0.9rem' }}>
                    Admin Remark
                  </label>
                </div>
                <textarea
                  rows="4"
                  value={editRemarkForm.remark}
                  onChange={e => setEditRemarkForm({ ...editRemarkForm, remark: e.target.value })}
                  placeholder="Write a remark for the faculty (optional for Approve, required for Reject)..."
                  style={{
                    width: '100%',
                    resize: 'vertical',
                    fontSize: '0.875rem',
                    lineHeight: '1.6',
                    padding: '12px 14px',
                    border: '1.5px solid #e5e7eb',
                    borderRadius: '12px',
                    outline: 'none',
                    fontFamily: 'inherit',
                    color: '#374151',
                    background: 'white',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                    wordBreak: 'break-all'
                  }}
                />
                <p style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '6px', marginBottom: 0 }}>
                  💡 Remark is optional when approving, but required when rejecting.
                </p>
              </div>
            </div>

            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid #f3f4f6',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#fafafa'
            }}>
              <button
                onClick={() => setShowAdminActionsModal(false)}
                style={{
                  padding: '9px 22px',
                  borderRadius: '10px',
                  border: '1.5px solid #e5e7eb',
                  backgroundColor: 'white',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                }}
              >Close</button>
              <button
                onClick={handleSaveRemark}
                style={{
                  padding: '11px 26px',
                  borderRadius: '14px',
                  border: 'none',
                  backgroundColor: '#0b1c2d',
                  backgroundImage: 'linear-gradient(135deg, #0b1c2d 0%, #1a3a52 100%)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  boxShadow: '0 8px 16px -4px rgba(11,28,45,0.4)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 12px 20px -4px rgba(11,28,45,0.5)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 8px 16px -4px rgba(11,28,45,0.4)';
                }}
              >
                <Check size={18} strokeWidth={2.5} />
                Submit Remark
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && detailItem && (
        <div
          className="modal-overlay"
          onClick={() => setShowDetailModal(false)}
          style={{ backdropFilter: 'blur(4px)', zIndex: 1000 }}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '550px',
              width: '95%',
              borderRadius: '24px',
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.2)',
              animation: 'fadeInScale 0.25s cubic-bezier(0.34,1.56,0.64,1)',
              background: '#f8fafc'
            }}
          >
            {/* Header */}
            <div style={{
              padding: '24px 28px',
              background: 'linear-gradient(135deg, #0b1c2d 0%, #1a3a52 100%)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{
                  width: '45px', height: '45px',
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backdropFilter: 'blur(8px)'
                }}>
                  <Eye size={22} color="#facc15" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Milestone Details</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', opacity: 0.8 }}>Full review of timeline event</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                  width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: 'white'
                }}
              >×</button>
            </div>

            {/* Body */}
            <div style={{ padding: '28px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Year</label>
                  <div style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>{detailItem.year}</div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Category</label>
                  <div style={{ display: 'inline-block' }}>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      backgroundColor: detailItem.category === 'Education' ? '#eff6ff' : detailItem.category === 'Career' ? '#f0fdf4' : '#fff7ed',
                      color: detailItem.category === 'Education' ? '#2563eb' : detailItem.category === 'Career' ? '#166534' : '#ea580c'
                    }}>
                      {detailItem.category}
                    </span>
                  </div>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Milestone Title</label>
                  <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>{detailItem.event_title}</div>
                </div>
              </div>

              <div style={{ marginBottom: '24px', padding: '16px', backgroundColor: 'white', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <label style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Description</label>
                <div style={{ fontSize: '0.95rem', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {detailItem.description || 'No description provided.'}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div style={{ padding: '12px', backgroundColor: 'white', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <label style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Approval Status</label>
                  <span style={{
                    fontSize: '0.85rem', fontWeight: 700,
                    color: detailItem.approval_status === 'Approved' ? '#059669' : detailItem.approval_status === 'Rejected' ? '#dc2626' : '#d97706'
                  }}>
                    {detailItem.approval_status || 'Pending'}
                  </span>
                </div>
                {detailItem.admin_remark && (
                  <div style={{ gridColumn: 'span 2', padding: '16px', backgroundColor: '#fffbeb', borderRadius: '16px', border: '1px solid #fef3c7' }}>
                    <label style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Admin remark</label>
                    <div style={{ fontSize: '0.9rem', color: '#78350f', italic: true }}>"{detailItem.admin_remark}"</div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '20px 28px', backgroundColor: 'white', borderTop: '1px solid #e2e8f0', textAlign: 'right' }}>
              <button
                className="btn btn-primary"
                onClick={() => setShowDetailModal(false)}
                style={{ borderRadius: '10px', padding: '10px 25px' }}
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

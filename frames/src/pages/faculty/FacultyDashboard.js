import React, { useState, useEffect } from 'react';
import {
  User,
  FileText,
  Award,
  Layers,
  LogOut,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Briefcase,
  Mail,
  Calendar,
  IdCard,
  Search,
  Edit,
  Eye,
  Trash,
  Image,
  Bell,
  Plus,
  Trophy,
  Download,
  Clock,
  ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../admin/AdminDashboard.css';

const FacultyDashboard = () => {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('profile');
  const [facultyData, setFacultyData] = useState(null);
  const [profileData, setProfileData] = useState({
    bio: "",
    research_interest: "",
    profile_photo: ""
  });
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    bio: "",
    research_interest: "",
    profile_photo: "",
    name: "" // Added name to edit form
  });
  const [contributionTypes, setContributionTypes] = useState([]);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState({ password: "" });
  const [unreadCount, setUnreadCount] = useState(0);
  const [contributionGroups, setContributionGroups] = useState({ activity: [], publication: [], patent: [], achievement: [] });
  const [expandedMenus, setExpandedMenus] = useState({});
  const [viewFilter, setViewFilter] = useState("All");
  const [showInactiveDeptPopup, setShowInactiveDeptPopup] = useState(false);

  // Contribution State
  const [contributions, setContributions] = useState([]);
  const [portfoliosHistory, setPortfoliosHistory] = useState([]);
  const [showContribModal, setShowContribModal] = useState(false);
  const [contribForm, setContribForm] = useState({
    title: "", year: new Date().getFullYear(), activity_type_id: "",
    organizer: "", venue: "", duration: "", description: "", certificate_url: "",
    journal_or_conference: "", issn_isbn: "", authors: "", publication_url: "",
    patent_no: "", status: "Published", application_date: "",
    award_name: "", awarded_by: "", award_date: ""
  });
  const [patentNoError, setPatentNoError] = useState("");
  const [modalMode, setModalMode] = useState("add"); // "add", "edit", "view"
  const [currentMasterId, setCurrentMasterId] = useState(null);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [facultyData]);

  const fetchUnreadCount = async () => {
    if (!facultyData) return;
    try {
      const response = await fetch(`http://localhost:5000/api/notifications/count/faculty?id=${facultyData.faculty_id}`);
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.count);
      }
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      navigate("/login");
      return;
    }

    const user = JSON.parse(userStr);
    if (user.login_type !== "faculty") {
      navigate("/");
      return;
    }

    if (user.faculty_info) {
      const fetchFreshData = async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/faculty/${user.faculty_info.faculty_id}`);
          if (res.ok) {
            const freshData = await res.json();
            // Merge with existing facultyData to preserve locally set fields like password
            setFacultyData(prev => ({ ...prev, ...freshData }));
            setEditForm(prev => ({ ...prev, name: freshData.name }));
            const updatedUser = { ...user, faculty_info: { ...user.faculty_info, ...freshData } };
            localStorage.setItem("user", JSON.stringify(updatedUser));
          }
          else {
            setFacultyData(user.faculty_info);
            setEditForm(prev => ({ ...prev, name: user.faculty_info.name }));
          }
        } catch (e) {
          setFacultyData(user.faculty_info);
          setEditForm(prev => ({ ...prev, name: user.faculty_info.name }));
        }
      };

      const checkCounts = async () => {
        const categories = ['activity', 'publication', 'patent', 'achievement'];
        const groups = {};
        for (const cat of categories) {
          try {
            const res = await fetch(`http://localhost:5000/api/${cat}/${user.faculty_info.faculty_id}`);
            if (res.ok) {
              const data = await res.json();
              groups[cat] = Array.from(new Set(data.map(item => item.type_name)));
            }
          } catch (e) { groups[cat] = []; }
        }
        setContributionGroups(groups);
      };

      const loadAll = async () => {
        setLoading(true);
        await Promise.all([
          fetchFreshData(),
          fetchProfile(user.faculty_info.faculty_id),
          fetchContributionTypes(),
          checkCounts()
        ]);
        setLoading(false);
      };

      loadAll().then(() => {
        // After loading, check if department is inactive
        // We re-read from fresh data via facultyData state (may need a small delay)
        const checkDeptStatus = async () => {
          try {
            const res = await fetch(`http://localhost:5000/api/faculty/${user.faculty_info.faculty_id}`);
            if (res.ok) {
              const data = await res.json();
              if (data.department_is_active === false) {
                setShowInactiveDeptPopup(true);
              }
            }
          } catch(e) {}
        };
        checkDeptStatus();
      });
    } else {
      handleLogout();
    }
  }, [navigate]);

  useEffect(() => {
    if (activeView !== 'profile' && activeView !== 'notifications') {
      if (activeView === 'portfolios') {
        fetchPortfolios();
      } else {
        fetchContributions();
      }
    }
  }, [activeView, facultyData]);

  const fetchPortfolios = async () => {
    if (!facultyData) return;
    try {
      const response = await fetch(`http://localhost:5000/api/portfolio/list/${facultyData.faculty_id}`);
      if (response.ok) {
        setPortfoliosHistory(await response.json());
      }
    } catch (e) {
      console.error("Error fetching portfolios", e);
    }
  };

  // Refresh contribution types when switching views to ensure sidebar is up to date
  useEffect(() => {
    fetchContributionTypes();
  }, [activeView]);

  const fetchContributions = async () => {
    if (!facultyData) return;
    try {
      const category = activeView;
      const response = await fetch(`http://localhost:5000/api/${category}/${facultyData.faculty_id}`);
      if (response.ok) {
        const data = await response.json();
        setContributions(data);
        // Update specific groups for sidebar sync
        setContributionGroups(prev => ({
          ...prev,
          [category]: Array.from(new Set(data.map(item => item.type_name)))
        }));
      }
    } catch (error) {
      console.error("Error fetching contributions:", error);
    }
  };

  const handleRequestActivation = async (item) => {
    try {
      const res = await fetch(`http://localhost:5000/api/contributions/${item.activity_master_id}/request-activation`, {
        method: "POST"
      });
      if (res.ok) {
        alert("Activation request sent to Admin.");
        fetchContributions();
      } else {
        alert("Failed to send request.");
      }
    } catch (e) {
      alert("Error sending request.");
    }
  };

  const fetchAllContributionCounts = async () => {
    if (!facultyData) return;
    const categories = ['activity', 'publication', 'patent', 'achievement'];
    const groups = {};
    for (const cat of categories) {
      try {
        const res = await fetch(`http://localhost:5000/api/${cat}/${facultyData.faculty_id}`);
        if (res.ok) {
          const data = await res.json();
          groups[cat] = Array.from(new Set(data.map(item => item.type_name)));
        }
      } catch (e) { groups[cat] = []; }
    }
    setContributionGroups(groups);
  };

  const fetchContributionTypes = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/contribution-types");
      if (response.ok) {
        const data = await response.json();
        setContributionTypes(data);
      }
    } catch (error) {
      console.error("Error fetching types:", error);
    }
  };

  const fetchProfile = async (facultyId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/profile/${facultyId}`);
      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
        setEditForm(prev => ({ ...prev, ...data }));
      }
      // Also fetch badges
      const badgeRes = await fetch(`http://localhost:5000/api/badges/${facultyId}?public=true`);
      if (badgeRes.ok) {
        setBadges(await badgeRes.json());
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("login_id");
    localStorage.removeItem("login_type");
    navigate("/login");
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      // First update name and basic account stuff if needed
      if (editForm.name !== facultyData.name) {
        await fetch("http://localhost:5000/api/faculty/account/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            faculty_id: facultyData.faculty_id,
            name: editForm.name
          })
        });

        // Update local storage and state for the name
        const updatedFaculty = { ...facultyData, name: editForm.name };
        setFacultyData(updatedFaculty);
        const user = JSON.parse(localStorage.getItem("user"));
        user.faculty_info.name = editForm.name;
        localStorage.setItem("user", JSON.stringify(user));
      }

      const response = await fetch("http://localhost:5000/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: facultyData.faculty_id,
          bio: editForm.bio,
          research_interest: editForm.research_interest,
          profile_photo: editForm.profile_photo
        })
      });

      if (response.ok) {
        setProfileData({
          bio: editForm.bio,
          research_interest: editForm.research_interest,
          profile_photo: editForm.profile_photo
        });
        setShowEditModal(false);
        alert("Profile updated successfully!");
      } else {
        const errorData = await response.json();
        alert(`Failed to update profile: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Network error.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!accountForm.password) return alert("Please enter a new password");
    setIsSaving(true);
    try {
      const response = await fetch("http://localhost:5000/api/faculty/account/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: facultyData.faculty_id,
          password: accountForm.password
        })
      });

      if (response.ok) {
        // Update local storage
        const user = JSON.parse(localStorage.getItem("user"));
        user.faculty_info.password = accountForm.password;
        localStorage.setItem("user", JSON.stringify(user));

        setFacultyData({ ...facultyData, password: accountForm.password });
        setShowAccountModal(false);
        alert("Password updated successfully!");
      }
    } catch (error) {
      console.error("Update error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const MenuItem = ({ id, label, icon, subItems = [], depth = 0, category = null }) => {
    const isExpanded = expandedMenus[id];
    // For root items, category is the id itself. For sub-items, we use the passed category.
    const itemCategory = depth === 0 ? id : category;
    const isActive = activeView === itemCategory && (depth === 0 ? viewFilter === "All" : viewFilter === label);
    const hasSubmenu = subItems.length > 0;

    const handleMenuClick = (e) => {
      e.stopPropagation();
      if (hasSubmenu) {
        setExpandedMenus(prev => {
          if (prev[id]) {
            return depth === 0 ? {} : { ...prev, [id]: false };
          } else {
            return depth === 0 ? { [id]: true } : { ...prev, [id]: true };
          }
        });
      } else {
        if (depth === 0) {
          setExpandedMenus({});
        }
      }

      setActiveView(itemCategory);
      if (depth === 0) {
        setViewFilter("All");
      } else {
        setViewFilter(label);
      }
    };

    return (
      <div className="menu-item-wrapper">
        <div
          className={`nav-item ${isActive ? 'active' : ''}`}
          onClick={handleMenuClick}
        >
          <div className="nav-item-content" style={{ paddingLeft: depth * 15 }}>
            {icon || <div style={{ width: 20 }} />}
            <span>{label}</span>
          </div>
          {hasSubmenu && (
            isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          )}
        </div>
        {hasSubmenu && isExpanded && (
          <div className="submenu">
            {subItems.map(subLabel => (
              <MenuItem
                key={subLabel}
                id={`${id}-${subLabel}`}
                label={subLabel}
                depth={depth + 1}
                category={itemCategory}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    if (loading) return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#6b7280' }}>
        <p>Loading your profile...</p>
      </div>
    );

    switch (activeView) {
      case 'profile':
        return (
          <div className="fade-in">
            <div className="content-header">
              <h1 className="page-title">My Profile</h1>
              <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
                <Edit size={18} /> Edit Profile
              </button>
            </div>

            <div className="card" style={{ padding: "0", overflow: "hidden" }}>
              <div style={{
                height: "120px",
                background: "linear-gradient(135deg, #0b1c2d 0%, #1a2e42 100%)",
                position: "relative"
              }}>
                <div style={{
                  position: "absolute",
                  bottom: "-50px",
                  left: "40px",
                  width: "140px",
                  height: "140px",
                  borderRadius: "20px",
                  backgroundColor: "white",
                  padding: "5px",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.1)"
                }}>
                  {profileData.profile_photo ? (
                    <img
                      src={profileData.profile_photo}
                      alt="Profile"
                      style={{ width: "100%", height: "100%", borderRadius: "15px", objectFit: "cover" }}
                    />
                  ) : (
                    <div style={{
                      width: "100%", height: "100%", borderRadius: "15px",
                      backgroundColor: "#facc15", display: "flex",
                      alignItems: "center", justifyContent: "center",
                      fontSize: "56px", fontWeight: "bold", color: "#0b1c2d"
                    }}>
                      {facultyData?.name?.charAt(0) || "F"}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ padding: "70px 40px 40px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "30px" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "32px", color: "#111827", fontWeight: 700 }}>{facultyData?.name}</h2>
                    <p style={{ margin: "5px 0 0", color: "#6b7280", fontSize: "1.2rem" }}>{facultyData?.designation}</p>

                  </div>
                  <span style={{
                    padding: "8px 20px",
                    backgroundColor: facultyData?.status === 'Active' ? '#ecfdf5' : facultyData?.status === 'On Leave' ? '#eff6ff' : '#fef2f2',
                    color: facultyData?.status === 'Active' ? '#059669' : facultyData?.status === 'On Leave' ? '#2563eb' : '#dc2626',
                    borderRadius: "100px", fontSize: "0.9rem", fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)"
                  }}>
                    {facultyData?.status || 'Active'}
                  </span>
                </div>

                <div style={{ marginBottom: "40px" }}>
                  <h4 style={{ color: "#374151", marginBottom: "10px", fontSize: "1.1rem" }}>Professional Biography</h4>
                  <p style={{ color: "#6b7280", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>
                    {profileData.bio || "No biography added yet. Click 'Edit Profile' to add one."}
                  </p>
                </div>

                <div style={{ marginBottom: "40px" }}>
                  <h4 style={{ color: "#374151", marginBottom: "15px", fontSize: "1.1rem" }}>Research Interests</h4>
                  {profileData.research_interest ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                      {profileData.research_interest.split(',').map((interest, idx) => (
                        <span key={idx} style={{
                          padding: "6px 16px",
                          backgroundColor: "rgba(250, 204, 21, 0.1)",
                          color: "#854d0e",
                          border: "1px solid rgba(250, 204, 21, 0.3)",
                          borderRadius: "50px",
                          fontSize: "0.85rem",
                          fontWeight: 500
                        }}>
                          {interest.trim()}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "#6b7280", fontStyle: "italic" }}>No research interests added yet.</p>
                  )}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px" }}>
                  <InfoItem icon={<Briefcase size={20} />} label="Department" value={facultyData?.department || "N/A"} />
                  <InfoItem icon={<BookOpen size={20} />} label="Qualification" value={facultyData?.qualification} />
                  <InfoItem icon={<Award size={20} />} label="Experience" value={`${facultyData?.experience} Years`} />
                  <InfoItem icon={<Mail size={20} />} label="Email Address" value={facultyData?.college_mail} />
                  <InfoItem icon={<IdCard size={20} />} label="Employee ID" value={`#${facultyData?.faculty_id}`} />
                  <InfoItem icon={<Calendar size={20} />} label="Join Date" value={facultyData?.join_date ? new Date(facultyData.join_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : "N/A"} />
                </div>

                {/* Achievement Badge Panel */}
                {badges.length > 0 && (
                  <div style={{ marginTop: "40px", borderTop: "1px solid #f3f4f6", paddingTop: "30px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
                      <div style={{ padding: "8px", backgroundColor: "#fef3c7", borderRadius: "10px", color: "#d97706" }}>
                        <Trophy size={24} />
                      </div>
                      <h3 style={{ fontSize: "1.4rem", fontWeight: 700, color: "#111827", margin: 0 }}>Achievement Badges</h3>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "15px" }}>
                      {badges.map((b, idx) => (
                        <div key={idx} style={{
                          padding: "20px",
                          backgroundColor: "#fffbeb",
                          border: "1px solid #fde68a",
                          borderRadius: "16px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px"
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                              <span style={{
                                display: "inline-block",
                                padding: "4px 12px",
                                backgroundColor: "#facc15",
                                color: "#0b1c2d",
                                borderRadius: "8px",
                                fontSize: "0.75rem",
                                fontWeight: 800,
                                textTransform: "uppercase",
                                marginBottom: "8px"
                              }}>
                                {b.badge_year}
                              </span>
                              <h4 style={{ margin: 0, fontSize: "1.15rem", color: "#111827", fontWeight: 700 }}>{b.badge_type}</h4>
                            </div>
                            <Award size={32} color="#facc15" />
                          </div>
                          {b.remarks && (
                            <p style={{ margin: 0, fontSize: "0.95rem", color: "#92400e", fontStyle: "italic" }}>
                              "{b.remarks}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {
              showEditModal && (
                <div className="modal-overlay">
                  <div className="modal-content" style={{ width: "600px", maxWidth: "90%" }}>
                    <div className="modal-header">
                      <h2 className="modal-title">Edit Profile Details</h2>
                      <button onClick={() => setShowEditModal(false)} className="close-btn">×</button>
                    </div>
                    <div className="form-body">
                      <div style={{ marginBottom: "25px", display: "flex", flexDirection: "column", alignItems: "center", gap: "15px" }}>
                        <label className="form-label" style={{ alignSelf: "flex-start" }}>Profile Photo</label>
                        <div style={{
                          width: "120px",
                          height: "120px",
                          borderRadius: "20px",
                          border: "2px dashed #d1d5db",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          backgroundColor: "#f9fafb"
                        }}>
                          {editForm.profile_photo ? (
                            <img src={editForm.profile_photo} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            <Image size={40} color="#9ca3af" />
                          )}
                        </div>

                        <label
                          className="btn btn-secondary"
                          style={{
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "0.9rem"
                          }}
                        >
                          <Image size={18} />
                          Choose from Gallery
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={async (e) => {
                              const file = e.target.files[0];
                              if (!file) return;

                              const formData = new FormData();
                              formData.append("photo", file);

                              try {
                                const response = await fetch("http://localhost:5000/api/profile/upload", {
                                  method: "POST",
                                  body: formData
                                });

                                if (response.ok) {
                                  const data = await response.json();
                                  setEditForm({ ...editForm, profile_photo: data.photo_url });
                                } else {
                                  alert("Failed to upload image");
                                }
                              } catch (error) {
                                console.error("Upload error:", error);
                                alert("Error uploading image");
                              }
                            }}
                          />
                        </label>
                        <p style={{ fontSize: "0.75rem", color: "#6b7280" }}>Supported formats: JPG, PNG, GIF</p>
                      </div>
                      <div style={{ marginBottom: "20px" }}>
                        <label className="form-label">Full Name</label>
                        <input
                          type="text"
                          className="form-input"
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          placeholder="Enter your full name"
                        />
                      </div>
                      <div style={{ marginBottom: "20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <label className="form-label" style={{ margin: 0 }}>Professional Biography</label>
                          <span style={{ fontSize: "0.7rem", color: "#f59e0b", fontWeight: 600, backgroundColor: "#fffbeb", padding: "2px 8px", borderRadius: "5px", border: "1px solid #fef3c7" }}>
                            Press <kbd style={{ background: "#eee", padding: "1px 3px", borderRadius: "3px", border: "1px solid #ccc" }}>Tab</kbd> for AI helper
                          </span>
                        </div>
                        <textarea
                          className="form-input"
                          rows="6"
                          value={editForm.bio}
                          onKeyDown={(e) => {
                            if (e.key === 'Tab' && (!editForm.bio || editForm.bio.trim() === "")) {
                              e.preventDefault();
                              const joinYear = facultyData?.join_date ? new Date(facultyData.join_date).getFullYear() : new Date().getFullYear();
                              const pubCount = contributionGroups?.publication?.length || 0;
                              const exp = parseInt(facultyData?.experience) || 0;
                              const gender = facultyData?.gender?.toLowerCase();
                              const subj = gender === 'male' ? 'He' : (gender === 'female' ? 'She' : 'They');
                              const poss = gender === 'male' ? 'His' : (gender === 'female' ? 'Her' : 'Their');
                              const obj = gender === 'male' ? 'him' : (gender === 'female' ? 'her' : 'them');
                              const verb = (subj === 'They') ? 'have' : 'has';

                              const prompt = `${facultyData?.name} joined Rajagiri College of Management and Applied Sciences as an ${facultyData?.designation} in ${joinYear}. With over ${exp} years of expertise, ${subj.toLowerCase()} ${verb} contributed to ${pubCount} research publications. Previously, ${subj.toLowerCase()} worked at reputed institutions as a faculty member from ${joinYear - exp} to ${joinYear}. ${poss} academic journey includes a ${facultyData?.qualification} degree completed with distinction. Currently, ${subj.toLowerCase()} ${verb === 'has' ? 'is' : 'are'} focused on advanced research and pedagogical innovation within the Department of ${facultyData?.department}.`;
                              setEditForm({ ...editForm, bio: prompt });
                            }
                          }}
                          onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                          placeholder="Tell something about your professional journey..."
                          style={{ resize: "vertical", lineHeight: "1.5" }}
                        />
                      </div>
                      <div style={{ marginBottom: "20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <label className="form-label" style={{ margin: 0 }}>Research Interests</label>
                          <span style={{ fontSize: "0.7rem", color: "#6366f1", fontWeight: 600, backgroundColor: "#eef2ff", padding: "2px 8px", borderRadius: "5px", border: "1px solid #e0e7ff" }}>
                            Press <kbd style={{ background: "#eee", padding: "1px 3px", borderRadius: "3px", border: "1px solid #ccc" }}>Tab</kbd> for suggestions
                          </span>
                        </div>
                        <textarea
                          className="form-input"
                          rows="4"
                          value={editForm.research_interest}
                          onKeyDown={(e) => {
                            if (e.key === 'Tab' && (!editForm.research_interest || editForm.research_interest.trim() === "")) {
                              e.preventDefault();
                              const suggestions = "Artificial Intelligence, Machine Learning, Data Structures, Software Engineering, Cloud Computing";
                              setEditForm({ ...editForm, research_interest: suggestions });
                            }
                          }}
                          onChange={(e) => setEditForm({ ...editForm, research_interest: e.target.value })}
                          placeholder="Ex: Machine Learning, Cloud Computing, Data Science (use commas to separate)"
                          style={{ resize: "vertical" }}
                        />
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button className="btn btn-secondary" onClick={() => setShowEditModal(false)} disabled={isSaving}>Cancel</button>
                      <button className="btn btn-primary" onClick={handleSaveProfile} disabled={isSaving}>
                        {isSaving ? "Saving..." : "Save Profile"}
                      </button>
                    </div>
                  </div>
                </div>
              )
            }
          </div>
        );
      case 'notifications':
        return (
          <NotificationsView
            facultyId={facultyData.faculty_id}
            onOpenAccount={() => {
              setAccountForm({ password: facultyData.password || "" });
              setShowAccountModal(true);
            }}
            onRefreshCount={fetchUnreadCount}
            onNavigateToContribution={(type) => {
              setActiveView(type);
              setViewFilter("All");
            }}
          />
        );
      case 'my-timeline':
        return (
          <div className="fade-in">
            <TimelineManagementView facultyId={facultyData.faculty_id} facultyName={facultyData.name} />
          </div>
        );
      case "portfolios":
        return (
          <div className="fade-in">
            <div className="content-header">
              <h1 className="page-title">My Portfolios</h1>
            </div>

            <div className="card">
              <div style={{ textAlign: "center", padding: "60px 40px" }}>
                <div style={{
                  width: "80px", height: "80px", borderRadius: "50%", backgroundColor: "#eff6ff",
                  display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px"
                }}>
                  <FileText size={40} color="#3b82f6" />
                </div>
                <h3 style={{ fontSize: "1.5rem", marginBottom: "10px", color: "#111827" }}>Generate Your Portfolio</h3>
                <p style={{ color: "#6b7280", marginBottom: "30px", maxWidth: "500px", margin: "0 auto 30px" }}>
                  Create a professional PDF portfolio including your profile, biography, publications, activities, patents, and achievements.
                </p>

                <button
                  className="btn btn-primary"
                  style={{ padding: "12px 24px", fontSize: "1rem" }}
                  onClick={async (e) => {
                    const btn = e.target.closest('button');
                    const originalText = btn.innerHTML;
                    btn.disabled = true;
                    btn.innerHTML = "Generating...";

                    try {
                      const response = await fetch(`http://localhost:5000/api/portfolio/generate/${facultyData?.faculty_id}`, { method: "POST" });
                      if (!response.ok) {
                        const errorText = await response.text();
                        try {
                          const errorJson = JSON.parse(errorText);
                          alert(`Error: ${errorJson.message}`);
                        } catch {
                          alert(`Server Error: ${response.status} ${response.statusText}`);
                        }
                        return;
                      }
                      const result = await response.json();
                      // Create a link and click it to trigger download
                      const link = document.createElement('a');
                      link.href = result.url;
                      link.download = result.filename;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      alert("Portfolio generated and downloaded!");
                      fetchPortfolios();
                    } catch (e) {
                      alert("Error generating portfolio: " + e.message);
                      console.error(e);
                    } finally {
                      btn.disabled = false;
                      btn.innerHTML = originalText;
                    }
                  }}
                >
                  <FileText size={20} style={{ marginRight: "8px" }} /> Generate & Download PDF
                </button>
              </div>
            </div>

            {/* History Section */}
            <div style={{ marginTop: "30px" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "15px", color: "#1f2937" }}>Past Portfolios</h3>
              {portfoliosHistory && portfoliosHistory.length > 0 ? (
                <div className="card" style={{ padding: "0" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Generated On</th>
                        <th>Filename</th>
                        <th style={{ textAlign: "right" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {portfoliosHistory.map((p) => (
                        <tr key={p.portfolio_id}>
                          <td>{p.generated_on}</td>
                          <td>{p.filename}</td>
                          <td style={{ textAlign: "right" }}>
                            <a
                              href={p.url}
                              download={p.filename}
                              className="btn btn-secondary"
                              style={{ padding: "5px 10px", fontSize: "0.8rem", textDecoration: "none" }}
                            >
                              <Download size={14} style={{ marginRight: "5px" }} /> Download
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "#9ca3af", padding: "20px" }}>No previous portfolios found.</div>
              )}
            </div>
          </div>
        );

      default:
        // Dynamic check for contribution views
        // Note: uniqueCategories must be available in scope or we use contributionTypes directly
        const isDynamicCategory = contributionTypes.some(t => t.category.toLowerCase() === activeView.toLowerCase());

        if (isDynamicCategory || ['activity', 'publication', 'patent', 'achievement'].includes(activeView)) {
          return (
            <ContributionListView
              category={activeView}
              contributions={contributions}
              externalFilter={viewFilter}
              onFilterChange={setViewFilter}
              onAdd={() => {
                setModalMode("add");
                setContribForm({
                  title: "", year: new Date().getFullYear(), activity_type_id: contributionTypes.filter(t => t.category.toLowerCase().includes(activeView === 'achievement' ? 'achievement' : activeView))[0]?.activity_type_id || "",
                  organizer: "", venue: "", duration: "", description: "", certificate_url: "",
                  journal_or_conference: "", issn_isbn: "", authors: "", publication_url: "",
                  patent_no: "", status: "Published", application_date: "",
                  award_name: "", awarded_by: "", award_date: ""
                });
                setPatentNoError("");
                setShowContribModal(true);
              }}
              onEdit={(item) => {
                setModalMode("edit");
                setCurrentMasterId(item.activity_master_id);
                setContribForm({
                  title: item.title,
                  year: item.year,
                  activity_type_id: contributionTypes.find(t => t.name === item.type_name)?.activity_type_id || "",
                  organizer: item.organizer || "",
                  venue: item.venue || "",
                  duration: item.duration || "",
                  description: item.description || "",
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
                setPatentNoError("");
                setShowContribModal(true);
              }}
              onView={(item) => {
                setModalMode("view");
                setContribForm({
                  title: item.title,
                  year: item.year,
                  activity_type_id: contributionTypes.find(t => t.name === item.type_name)?.activity_type_id || "",
                  organizer: item.organizer || "",
                  venue: item.venue || "",
                  duration: item.duration || "",
                  description: item.description || "",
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
                setPatentNoError("");
                setShowContribModal(true);
              }}
              onToggleStatus={async (item) => {
                try {
                  const res = await fetch(`http://localhost:5000/api/contributions/${item.activity_master_id}/toggle-status`, {
                    method: "PATCH"
                  });
                  if (res.ok) {
                    await fetchContributions();
                  } else {
                    const err = await res.json();
                    alert(err.message || "Failed to update status");
                  }
                } catch (error) {
                  alert("Error updating status");
                }
              }}
              onRequestActivation={handleRequestActivation}
              onToggleTimelineStatus={async (item) => {
                try {
                  const res = await fetch(`http://localhost:5000/api/timeline/${item.timeline_id}/toggle-status`, {
                    method: "PATCH"
                  });
                  if (res.ok) {
                    // Logic to refresh timeline list
                    // Since fetchEntries is local to TimelineManagementView, 
                    // this specific onToggleTimelineStatus in ContributionListView (for categories like activity)
                    // isn't actually needed, but we'll fix the ref error anyway by providing a dummy or handled refresh.
                    // Actually, looking at the code, in the faculty dash, 
                    // the journey/timeline is managed by TimelineManagementView independently.
                    // The ContributionListView is used for activities/publications.
                    // So this prop likely shouldn't even be called here.
                  } else {
                    const err = await res.json();
                    alert(err.message || "Failed to update status");
                  }
                } catch (error) {
                  alert("Error updating status");
                }
              }}
            />
          );
        }

        return (
          <div className="fade-in">
            <div className="content-header"><h1 className="page-title">{activeView}</h1></div>
            <div className="card"><p>Under development or category not found.</p></div>
          </div>
        );
    }
  };

  const getIconForCategory = (category) => {
    const lower = category.toLowerCase();
    if (lower.includes('activity')) return <Award size={20} />;
    if (lower.includes('publication')) return <FileText size={20} />;
    if (lower.includes('patent')) return <Layers size={20} />;
    if (lower.includes('achievement')) return <Trophy size={20} />;
    if (lower.includes('news')) return <Bell size={20} />;
    return <FileText size={20} />; // Default
  };

  const uniqueCategories = Array.from(new Set(contributionTypes.map(t => t.category)));

  const InfoItem = ({ icon, label, value }) => (
    <div style={{
      display: "flex", gap: "15px", padding: "20px",
      backgroundColor: "#f9fafb", borderRadius: "12px", border: "1px solid #f3f4f6"
    }}>
      <div style={{ color: "#0b1c2d" }}>{icon}</div>
      <div>
        <label style={{ display: "block", fontSize: "0.8rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>
          {label}
        </label>
        <div style={{ fontSize: "1.05rem", color: "#111827", fontWeight: 600 }}>{value}</div>
      </div>
    </div>
  );

  return (
    <div className="admin-dashboard">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <div style={{ backgroundColor: "#facc15", color: "#0b1c2d", padding: "6px 12px", borderRadius: "10px", fontSize: "1.4rem", fontWeight: 800 }}>F</div>
            <span style={{ color: "white", fontWeight: 700 }}>Faculty Portal</span>
          </div>
        </div>

        <div className="nav-menu">
          <MenuItem id="profile" label="My Profile" icon={<User size={20} />} />
          <MenuItem id="portfolios" label="My Portfolios" icon={<FileText size={20} />} />
          <MenuItem id="my-timeline" label="My Journey" icon={<Clock size={20} />} />
          <div style={{ margin: "25px 15px 10px", fontSize: "0.75rem", fontWeight: 700, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Contributions</div>

          {uniqueCategories.map(category => {
            let id = category.toLowerCase();
            if (id.includes('achievement')) id = 'achievement';
            return (
              <MenuItem
                key={category}
                id={id}
                label={category}
                icon={getIconForCategory(category)}
                subItems={contributionTypes.filter(t => t.category.toLowerCase() === category.toLowerCase()).map(t => t.name)}
              />
            );
          })}
          <MenuItem
            id="notifications"
            label="Notifications"
            icon={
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
            }
          />
        </div>

        <div style={{ marginTop: "auto", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "20px" }}>
          <div className="nav-item" onClick={handleLogout} style={{ color: "#fda4af" }}>
            <div className="nav-item-content">
              <LogOut size={20} />
              <span>Logout</span>
            </div>
          </div>
        </div>
      </div>

      <div className="main-content">
        <style>{`
                    .fade-in { animation: fadeIn 0.4s ease-out; }
                    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                    .form-label { display: block; font-size: 0.9rem; color: #374151; font-weight: 600; marginBottom: 8px; }
                    .close-btn { background: none; border: none; font-size: 24px; color: #9ca3af; cursor: pointer; }
                `}</style>

        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginBottom: "30px" }}>
          <div
            onClick={() => {
              setAccountForm({ password: facultyData.password || "" });
              setShowAccountModal(true);
            }}
            style={{ display: "flex", alignItems: "center", gap: "12px", backgroundColor: "white", padding: "8px 20px", borderRadius: "100px", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", border: "1px solid #f3f4f6", cursor: "pointer" }}
          >
            <div style={{ width: "35px", height: "35px", borderRadius: "50%", backgroundColor: "#facc15", display: "flex", alignItems: "center", justifyContent: "center", color: "#0b1c2d", fontWeight: 700, fontSize: "0.9rem" }}>
              {facultyData ? facultyData.name.charAt(0) : "F"}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: "0.9rem", color: "#111827", fontWeight: 600, lineHeight: 1 }}>{facultyData ? facultyData.name : "Faculty"}</span>
              <span style={{ fontSize: "0.7rem", color: "#6b7280", fontWeight: 500 }}>Faculty Account</span>
            </div>
          </div>
        </div>

        {showAccountModal && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ width: "400px" }}>
              <div className="modal-header">
                <h2 className="modal-title">Account Details</h2>
                <button onClick={() => setShowAccountModal(false)} className="close-btn">×</button>
              </div>
              <div className="form-body">
                <div style={{ marginBottom: "20px" }}>
                  <label className="form-label">Username (Email)</label>
                  <input className="form-input" value={facultyData?.college_mail || ""} disabled />
                </div>
                <div style={{ marginBottom: "20px" }}>
                  <label className="form-label">Password</label>
                  <input
                    type="text"
                    className="form-input"
                    value={accountForm.password}
                    onChange={e => setAccountForm({ password: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowAccountModal(false)}>Close</button>
                <button className="btn btn-primary" onClick={handleUpdatePassword}>Update Password</button>
              </div>
            </div>
          </div>
        )}

        {showContribModal && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ width: "600px" }}>
              <div className="modal-header">
                <h2 className="modal-title">{modalMode === "add" ? "Add " : modalMode === "edit" ? "Edit " : "View "}{activeView.charAt(0).toUpperCase() + activeView.slice(1)}</h2>
                <button onClick={() => setShowContribModal(false)} className="close-btn">×</button>
              </div>
              <div className="form-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
                {modalMode !== "add" && contribForm.admin_remark && (
                  <div style={{ gridColumn: "span 2", padding: "12px", backgroundColor: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px", marginBottom: "10px" }}>
                    <div style={{ fontWeight: 700, color: "#92400e", fontSize: "0.85rem", textTransform: "uppercase", marginBottom: "4px" }}>Admin Remark</div>
                    <div style={{ color: "#78350f", fontSize: "0.95rem", overflowWrap: 'anywhere', wordBreak: 'break-all', maxWidth: '100%', whiteSpace: 'normal', overflowX: 'hidden' }}>{contribForm.admin_remark}</div>
                  </div>
                )}
                <div style={{ gridColumn: "span 2" }}>
                  <label className="form-label">Title <span style={{ color: 'red' }}>*</span></label>
                  <input
                    className="form-input"
                    value={contribForm.title}
                    onChange={e => setContribForm({ ...contribForm, title: e.target.value })}
                    placeholder="Enter title"
                    disabled={modalMode === "view"}
                  />
                </div>
                <div>
                  <label className="form-label">Type <span style={{ color: 'red' }}>*</span></label>
                  <select
                    className="form-input"
                    value={contribForm.activity_type_id}
                    onChange={e => setContribForm({ ...contribForm, activity_type_id: e.target.value })}
                    disabled={modalMode === "view"}
                  >
                    <option value="">Select Type</option>
                    {contributionTypes
                      .filter(t => t.category.toLowerCase().includes(activeView === 'achievement' ? 'achievement' : activeView))
                      .map(t => (
                        <option key={t.activity_type_id} value={t.activity_type_id}>{t.name}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Year <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    value={contribForm.year}
                    onChange={e => setContribForm({ ...contribForm, year: e.target.value })}
                    disabled={modalMode === "view"}
                  />
                </div>

                {activeView === 'activity' && (
                  <>
                    <div style={{ gridColumn: "span 2" }}>
                      <label className="form-label">Organizer <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.organizer} onChange={e => setContribForm({ ...contribForm, organizer: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">Venue <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.venue} onChange={e => setContribForm({ ...contribForm, venue: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">Duration (HR : MIN : SEC) <span style={{ color: 'red' }}>*</span></label>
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
                            disabled={modalMode === "view"}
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
                            disabled={modalMode === "view"}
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
                            disabled={modalMode === "view"}
                          />
                          <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '11px', fontWeight: 600 }}>s</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activeView === 'publication' && (
                  <>
                    <div style={{ gridColumn: "span 2" }}>
                      <label className="form-label">Journal / Conference Name <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.journal_or_conference} onChange={e => setContribForm({ ...contribForm, journal_or_conference: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">ISSN / ISBN <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.issn_isbn} onChange={e => setContribForm({ ...contribForm, issn_isbn: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">URL</label>
                      <input className="form-input" value={contribForm.publication_url} onChange={e => setContribForm({ ...contribForm, publication_url: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div style={{ gridColumn: "span 2" }}>
                      <label className="form-label">Authors <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.authors} onChange={e => setContribForm({ ...contribForm, authors: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                  </>
                )}

                {activeView === 'patent' && (
                  <>
                    <div>
                      <label className="form-label">Patent Number <span style={{ color: 'red' }}>*</span></label>
                      <input
                        className="form-input"
                        value={contribForm.patent_no}
                        onChange={e => {
                          const val = e.target.value;
                          setContribForm({ ...contribForm, patent_no: val });
                          // Real-time uniqueness check against already-loaded patents (client-side)
                          if (val.trim()) {
                            const duplicate = (contributionGroups.patent || []).some(p =>
                              p.patent_no &&
                              p.patent_no.toLowerCase() === val.trim().toLowerCase() &&
                              p.activity_master_id !== currentMasterId
                            );
                            setPatentNoError(duplicate ? `Patent number "${val.trim()}" is already used. Please enter a unique number.` : "");
                          } else {
                            setPatentNoError("");
                          }
                        }}
                        disabled={modalMode === "view"}
                        style={patentNoError ? { borderColor: '#dc2626', backgroundColor: '#fff5f5' } : {}}
                      />
                      {patentNoError && (
                        <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                          {patentNoError}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="form-label">Status <span style={{ color: 'red' }}>*</span></label>
                      <select className="form-input" value={contribForm.status} onChange={e => setContribForm({ ...contribForm, status: e.target.value })} disabled={modalMode === "view"}>
                        <option value="Published">Published</option>
                        <option value="Granted">Granted</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Application Date <span style={{ color: 'red' }}>*</span></label>
                      <input type="date" className="form-input" value={contribForm.application_date} onChange={e => setContribForm({ ...contribForm, application_date: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                  </>
                )}

                {activeView === 'achievement' && (
                  <>
                    <div style={{ gridColumn: "span 2" }}>
                      <label className="form-label">Award Name <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.award_name} onChange={e => setContribForm({ ...contribForm, award_name: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">Awarded By <span style={{ color: 'red' }}>*</span></label>
                      <input className="form-input" value={contribForm.awarded_by} onChange={e => setContribForm({ ...contribForm, awarded_by: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                    <div>
                      <label className="form-label">Award Date <span style={{ color: 'red' }}>*</span></label>
                      <input type="date" className="form-input" value={contribForm.award_date} onChange={e => setContribForm({ ...contribForm, award_date: e.target.value })} disabled={modalMode === "view"} />
                    </div>
                  </>
                )}

                {/* Description field for all types */}
                <div style={{ gridColumn: "span 2" }}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={contribForm.description}
                    onChange={e => setContribForm({ ...contribForm, description: e.target.value })}
                    placeholder="Enter description (optional)"
                    disabled={modalMode === "view"}
                    rows="3"
                    style={{ resize: 'vertical', minHeight: '80px' }}
                  />
                </div>

                {/* Proof / Certificate for all types */}
                <div style={{ gridColumn: "span 2" }}>
                  <label className="form-label">Proof / Certificate</label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <input
                      type="text"
                      className="form-input"
                      value={contribForm.certificate_url}
                      onChange={e => setContribForm({ ...contribForm, certificate_url: e.target.value })}
                      placeholder="URL or upload file"
                      readOnly={modalMode === "view"}
                    />
                    {modalMode !== "view" && (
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
                    )}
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
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowContribModal(false)}>{modalMode === "view" ? "Close" : "Cancel"}</button>
                {modalMode !== "view" && (
                  <button className="btn btn-primary" onClick={async () => {
                    // Validation
                    if (!contribForm.title || !contribForm.activity_type_id || !contribForm.year) {
                      alert("Please fill all mandatory fields (marked with *).");
                      return;
                    }
                    if (activeView === 'activity' && (!contribForm.organizer || !contribForm.venue || !contribForm.duration)) {
                      alert("Please fill all mandatory fields (marked with *).");
                      return;
                    }
                    if (activeView === 'publication' && (!contribForm.journal_or_conference || !contribForm.issn_isbn || !contribForm.authors)) {
                      alert("Please fill all mandatory fields (marked with *).");
                      return;
                    }
                    if (activeView === 'patent' && (!contribForm.patent_no || !contribForm.status || !contribForm.application_date)) {
                      alert("Please fill all mandatory fields (marked with *).");
                      return;
                    }
                    if (activeView === 'patent' && patentNoError) {
                      alert(patentNoError);
                      return;
                    }
                    if (activeView === 'achievement' && (!contribForm.award_name || !contribForm.awarded_by || !contribForm.award_date)) {
                      alert("Please fill all mandatory fields (marked with *).");
                      return;
                    }

                    try {
                      const method = modalMode === "add" ? "POST" : "PUT";
                      const url = modalMode === "add"
                        ? `http://localhost:5000/api/${activeView}`
                        : `http://localhost:5000/api/${activeView}/${currentMasterId}`;

                      const response = await fetch(url, {
                        method: method,
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ ...contribForm, faculty_id: facultyData?.faculty_id })
                      });
                      if (response.ok) {
                        alert(`${activeView} ${modalMode === "add" ? "added" : "updated"}!`);
                        setShowContribModal(false);
                        await fetchContributions();
                        await fetchAllContributionCounts();
                      } else {
                        const errorData = await response.json();
                        alert(`Error: ${errorData.message || 'Failed to save'}`);
                      }
                    } catch (e) { alert("Error"); }
                  }}>{modalMode === "add" ? "Save" : "Update"}</button>
                )}
              </div>
            </div>
          </div>
        )}

        <div style={{ flex: 1 }}>
          {renderContent()}
        </div>
      </div>

      {/* ===== INACTIVE DEPARTMENT NOTIFICATION POPUP ===== */}
      {showInactiveDeptPopup && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '24px',
            maxWidth: '460px',
            width: '100%',
            boxShadow: '0 30px 80px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            {/* Top accent bar */}
            <div style={{
              height: '6px',
              background: 'linear-gradient(90deg, #f59e0b, #ef4444)'
            }} />

            <div style={{ padding: '36px 36px 28px' }}>
              {/* Icon */}
              <div style={{
                width: '64px', height: '64px',
                borderRadius: '18px',
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '20px'
              }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>

              <h2 style={{
                fontSize: '1.4rem', fontWeight: 800,
                color: '#111827', margin: '0 0 12px'
              }}>
                Department Temporarily Unavailable
              </h2>

              <p style={{
                fontSize: '0.95rem', color: '#6b7280',
                lineHeight: 1.7, margin: '0 0 8px'
              }}>
                Your department (<strong style={{ color: '#374151' }}>{facultyData?.department || 'your department'}</strong>) has been temporarily set to <strong style={{ color: '#ef4444' }}>Inactive</strong> by the administrator.
              </p>

              <p style={{
                fontSize: '0.9rem', color: '#9ca3af',
                lineHeight: 1.6, margin: '0 0 24px'
              }}>
                The department is not currently visible on the public portal. Please check back later or contact the administrator for more information. Your existing data and contributions remain unaffected.
              </p>

              <div style={{
                padding: '14px 18px',
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '12px',
                marginBottom: '28px',
                fontSize: '0.85rem',
                color: '#92400e'
              }}>
                💡 <strong>Note:</strong> You can still log in and manage your profile and contributions. Only the public visibility of your department is affected.
              </div>

              <button
                onClick={() => setShowInactiveDeptPopup(false)}
                style={{
                  width: '100%',
                  padding: '13px',
                  background: 'linear-gradient(135deg, #0b1c2d, #1a3a5c)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  letterSpacing: '0.3px'
                }}
              >
                I Understand, Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ContributionListView = ({ category, contributions, externalFilter, onFilterChange, onAdd, onEdit, onView, onToggleStatus, onRequestActivation, onToggleTimelineStatus }) => {
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterActive, setFilterActive] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("desc"); // "desc" for newest first
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [selectedRemark, setSelectedRemark] = useState({ title: "", remark: "", status: "" });

  const filtered = contributions
    .filter(c => {
      const statusMatch = filterStatus === "All" || (c.approval_status || 'Pending') === filterStatus;
      const typeMatch = !externalFilter || externalFilter === "All" || c.type_name === externalFilter;
      const searchMatch = !searchQuery || 
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.type_name.toLowerCase().includes(searchQuery.toLowerCase());
      
      const activeMatch = filterActive === "All" || 
                         (filterActive === "Active" && c.is_active !== false) || 
                         (filterActive === "Inactive" && c.is_active === false) ||
                         (filterActive === "Requested" && c.activation_requested === true);

      return statusMatch && typeMatch && searchMatch && activeMatch;
    })
    .sort((a, b) => {
      if (sortOrder === "asc") return a.year - b.year;
      return b.year - a.year;
    });

  const handleViewRemark = (contribution) => {
    setSelectedRemark({
      title: contribution.title,
      remark: contribution.admin_remark || "No remark from admin yet.",
      status: contribution.approval_status || "Pending"
    });
    setShowRemarkModal(true);
  };

  return (
    <div className="fade-in">
      <div className="content-header">
        <h1 className="page-title">My {category.charAt(0).toUpperCase() + category.slice(1)}s</h1>
        <button
          className="btn btn-primary"
          onClick={onAdd}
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
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(11, 28, 45, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(11, 28, 45, 0.3)';
          }}
        >
          <Plus size={18} /> Add New
        </button>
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
              placeholder="Search by title..."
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
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Year</th>
              {category === 'activity' && <th>Organizer</th>}
              {category === 'publication' && <th>Journal/Conference</th>}
              {category === 'patent' && <th>Patent No</th>}
              {category === 'achievement' && <th>Award Name</th>}
              <th>Proof</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>No records found.</td></tr>
            ) : filtered.map((c, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 600 }}>
                  {c.title}
                  {c.is_active === false && (
                    <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#ef4444', fontWeight: 700, padding: '2px 6px', backgroundColor: '#fee2e2', borderRadius: '4px', textTransform: 'uppercase' }}>DISABLED</span>
                  )}
                  {c.activation_requested && (
                    <span style={{ marginLeft: 8, fontSize: '0.65rem', color: '#1e40af', fontWeight: 700, padding: '2px 6px', backgroundColor: '#dbeafe', borderRadius: '4px', textTransform: 'uppercase' }}>ACTIVATION REQUESTED</span>
                  )}
                </td>
                <td><span className="badge badge-blue">{c.type_name}</span></td>
                <td>{c.year}</td>
                {category === 'activity' && <td>{c.organizer}</td>}
                {category === 'publication' && <td>{c.journal_or_conference}</td>}
                {category === 'patent' && <td>{c.patent_no}</td>}
                {category === 'achievement' && <td>{c.award_name}</td>}
                <td>
                  {c.certificate_url ? (
                    <button
                      className="btn btn-secondary"
                      style={{
                        padding: '4px 10px',
                        fontSize: '0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        color: '#2563eb',
                        backgroundColor: '#eff6ff',
                        borderColor: '#93c5fd'
                      }}
                      onClick={() => window.open(c.certificate_url, '_blank')}
                      title="View Certificate/Proof"
                    >
                      <FileText size={14} /> View
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>No Proof</span>
                  )}
                </td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span className={`badge ${c.approval_status === 'Approved' ? 'badge-green' : c.approval_status === 'Disapproved' ? 'badge-red' : 'badge-yellow'}`}>
                      {c.approval_status || 'Pending'}
                    </span>
                    {c.admin_remark && (
                      <span style={{ fontSize: '0.7rem', color: '#6b7280', maxWidth: '120px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.admin_remark}>
                        Remark: {c.admin_remark}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex-row">
                    <button
                      className="btn btn-secondary"
                      style={{ padding: "5px 10px", backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
                      onClick={() => handleViewRemark(c)}
                      title="View Admin Remark"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                      </svg>
                    </button>
                    <button className="btn btn-secondary" style={{ padding: "5px 10px" }} onClick={() => onView(c)} title="View Details">
                      <Eye size={16} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: "5px 10px" }}
                      onClick={() => onEdit(c)}
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <select
                      value={c.is_active !== false ? 'Active' : (c.activation_requested ? 'Requested' : 'Inactive')}
                      onChange={(e_val) => {
                        if (e_val.target.value === 'Request') {
                          onRequestActivation(c);
                        } else if (e_val.target.value === 'Inactive' && c.is_active !== false) {
                           onToggleStatus(c);
                        }
                      }}
                      disabled={c.is_active !== false || c.activation_requested}
                      style={{
                        padding: '5px',
                        borderRadius: '8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        border: '1px solid',
                        cursor: (c.is_active !== false || c.activation_requested) ? 'not-allowed' : 'pointer',
                        outline: 'none',
                        appearance: 'auto',
                        backgroundColor: c.is_active !== false ? '#ecfdf5' : (c.activation_requested ? '#eff6ff' : '#fef2f2'),
                        color: c.is_active !== false ? '#065f46' : (c.activation_requested ? '#1e40af' : '#991b1b'),
                        borderColor: c.is_active !== false ? '#a7f3d0' : (c.activation_requested ? '#bfdbfe' : '#fecaca'),
                      }}
                      title={c.is_active !== false ? "Only Admin can make an active item inactive" : "Send activation request to Admin"}
                    >
                      <option value="Active">Active</option>
                      {c.is_active === false && !c.activation_requested && <option value="Inactive">Inactive</option>}
                      {c.is_active === false && !c.activation_requested && <option value="Request">Request Active</option>}
                      {c.is_active === false && c.activation_requested && <option value="Requested">Requested</option>}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Remark Modal */}
      {showRemarkModal && (
        <div className="modal-overlay" onClick={() => setShowRemarkModal(false)}>
          <div className="modal-content" style={{ maxWidth: '500px', width: '90%', overflowX: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Admin Remark</h2>
              <button onClick={() => setShowRemarkModal(false)} className="close-btn">×</button>
            </div>
            <div className="form-body">
              <div style={{ marginBottom: '15px' }}>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Contribution:</label>
                <p style={{ color: '#6b7280', overflowWrap: 'break-word', wordBreak: 'break-all' }}>{selectedRemark.title}</p>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Status:</label>
                <span className={`badge ${selectedRemark.status === 'Approved' ? 'badge-green' :
                  selectedRemark.status === 'Disapproved' ? 'badge-red' :
                    'badge-yellow'
                  }`} style={{ padding: '6px 12px', fontSize: '0.9rem' }}>
                  {selectedRemark.status}
                </span>
              </div>
              <div>
                <label style={{ fontWeight: 600, color: '#374151', display: 'block', marginBottom: '5px' }}>Remark:</label>
                <div style={{
                  padding: '12px',
                  backgroundColor: '#f9fafb',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  minHeight: '80px',
                  color: '#374151',
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-all',
                  width: '100%',
                  boxSizing: 'border-box',
                  overflowX: 'hidden',
                  display: 'block'
                }}>
                  {selectedRemark.remark}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRemarkModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const NotificationsView = ({ facultyId, onOpenAccount, onRefreshCount, onNavigateToContribution }) => {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUnread, setShowUnread] = useState(true);
  const [showRead, setShowRead] = useState(true);

  useEffect(() => {
    fetchNotifs();
  }, []);

  const fetchNotifs = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/notifications/faculty?id=${facultyId}`);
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

    const knownCategories = ["activity", "publication", "patent", "achievement"];

    if (target === "account_notch") {
      onOpenAccount();
    } else if (target && target.startsWith("contribution_view_")) {
      // Support two formats:
      //  NEW:  contribution_view_{category}_{master_id}  e.g. contribution_view_publication_42
      //  OLD:  contribution_view_{master_id}             e.g. contribution_view_37
      const parts = target.split("_");
      // parts[2] is the category in the new format, or the master_id (a number) in the old format
      const maybeCat = parts[2] || "";
      const category = knownCategories.includes(maybeCat) ? maybeCat : "activity";
      if (onNavigateToContribution) {
        onNavigateToContribution(category);
      }
    } else if (target && (target.startsWith("/faculty") || target.startsWith("/faculty/contributions"))) {
      // Legacy URL format — default to Activity view
      if (onNavigateToContribution) {
        onNavigateToContribution("activity");
      }
    }

    await fetchNotifs();
    onRefreshCount();
  };

  const unreadNotifs = notifs.filter(n => !n.is_read);
  const readNotifs = notifs.filter(n => n.is_read);

  const NotificationItem = ({ n }) => (
    <div key={n.id} style={{
      padding: "16px 20px",
      borderRadius: "12px",
      border: "1px solid #f3f4f6",
      backgroundColor: n.is_read ? "white" : "#eff6ff",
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
        <h1 className="page-title">Notifications</h1>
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
              borderRadius: "16px 16px 0 0"
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>
              New ({unreadNotifs.length})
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
              borderRadius: "16px 16px 0 0"
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem", color: "#374151" }}>
              Archive ({readNotifs.length})
            </h3>
            <span>{showRead ? "▲" : "▼"}</span>
          </div>
          {showRead && (
            <div style={{ padding: "15px 20px" }}>
              {loading ? <p>Loading...</p> : readNotifs.length === 0 ? <p style={{ color: "#9ca3af", textAlign: "center", padding: "20px" }}>No archived notifications.</p> : (
                readNotifs.map(n => <NotificationItem key={n.id} n={n} />)
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TimelineManagementView = ({ facultyId, facultyName }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add", "edit"
  const [currentEntry, setCurrentEntry] = useState(null);
  const [form, setForm] = useState({ year: new Date().getFullYear(), event_title: "", description: "", category: "Milestone" });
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
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTimelineStatus = async (item) => {
    try {
      const res = await fetch(`http://localhost:5000/api/timeline/${item.timeline_id}/toggle-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: 'faculty' })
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

  const handleRequestActivation = async (item) => {
    try {
      const res = await fetch(`http://localhost:5000/api/timeline/${item.timeline_id}/request-activation`, {
        method: "POST"
      });
      if (res.ok) {
        alert("Activation request sent to Admin.");
        fetchEntries();
      }
    } catch (e) { alert("Error"); }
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
    if (window.confirm("Do you want to permanently delete this milestone? This action cannot be undone.")) {
      await fetch(`http://localhost:5000/api/timeline/${id}`, { method: "DELETE" });
      fetchEntries();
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
      <div className="content-header">
        <h1 className="page-title">Manage Journey: {facultyName}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-primary" onClick={() => { setModalMode("add"); setForm({ year: new Date().getFullYear(), event_title: "", description: "", category: "Milestone" }); setShowModal(true); }}>
            <Plus size={18} /> Add Milestone
          </button>
        </div>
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
          <option value="Disapproved">Disapproved</option>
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
              <tr><td colSpan="5" style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>No milestones match your filters.</td></tr>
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
                <td><span className={`badge ${e.category === 'Education' ? 'badge-blue' : 'badge-gold'}`}>{e.category}</span></td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span className={`badge ${e.approval_status === 'Approved' ? 'badge-green' : e.approval_status === 'Disapproved' ? 'badge-red' : 'badge-yellow'}`}>
                      {e.approval_status || 'Pending'}
                    </span>
                    {e.admin_remark && (
                      <span style={{ fontSize: '0.7rem', color: '#6b7280', maxWidth: '120px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={e.admin_remark}>
                        Remark: {e.admin_remark}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex-row">
                    <button
                      className="btn btn-secondary"
                      title="View Details"
                      onClick={() => {
                        setDetailItem(e);
                        setShowDetailModal(true);
                      }}
                      style={{
                        padding: "6px",
                        color: "#6366f1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ opacity: (!e.approval_status || e.approval_status === "Pending") ? 0.5 : 1 }}
                      onClick={() => {
                        if (!e.approval_status || e.approval_status === 'Pending') {
                          alert("Notice: You can only edit this milestone after it has been reviewed by the admin.");
                        } else {
                          setModalMode("edit");
                          setCurrentEntry(e);
                          setForm({ ...e });
                          setShowModal(true);
                        }
                      }}
                      title={(!e.approval_status || e.approval_status === 'Pending') ? "Awaiting Review" : "Edit"}
                    >
                      <Edit size={16} />
                    </button>
                    <select
                      value={e.is_active !== false ? 'Active' : (e.activation_requested ? 'Requested' : 'Inactive')}
                      onChange={(e_val) => {
                        const val = e_val.target.value;
                        if (val === 'Inactive' && e.is_active !== false) {
                          if (window.confirm("Make this milestone inactive? You will need admin approval to activate it again.")) {
                            handleToggleTimelineStatus(e);
                          }
                        } else if (val === 'Request') {
                          handleRequestActivation(e);
                        }
                      }}
                      disabled={e.activation_requested}
                      style={{
                        padding: '4px',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        border: '1px solid',
                        cursor: e.activation_requested ? 'not-allowed' : 'pointer',
                        outline: 'none',
                        appearance: 'auto',
                        backgroundColor: e.is_active !== false ? '#ecfdf5' : (e.activation_requested ? '#eff6ff' : '#fef2f2'),
                        color: e.is_active !== false ? '#065f46' : (e.activation_requested ? '#1e40af' : '#991b1b'),
                        borderColor: e.is_active !== false ? '#a7f3d0' : (e.activation_requested ? '#bfdbfe' : '#fecaca'),
                      }}
                      title={e.activation_requested ? "Activation requested" : (e.is_active !== false ? "Click to make inactive" : "Request admin to activate")}
                    >
                      {e.is_active !== false ? (
                        <>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </>
                      ) : (
                        e.activation_requested ? (
                          <option value="Requested">Requested</option>
                        ) : (
                          <>
                            <option value="Inactive">Inactive</option>
                            <option value="Request">Request Active</option>
                          </>
                        )
                      )}
                    </select>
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
                <label className="form-label">Year</label>
                <input type="number" className="form-input" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label className="form-label">Title</label>
                <input className="form-input" value={form.event_title} onChange={e => setForm({ ...form, event_title: e.target.value })} placeholder="Ex: Career Start" />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label className="form-label">Category</label>
                <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="Milestone">Milestone</option>
                  <option value="Education">Education</option>
                  <option value="Career">Career</option>
                </select>
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label className="form-label">Description</label>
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
            <style>{`
              @keyframes fadeInScale {
                from { opacity: 0; transform: scale(0.93) translateY(10px); }
                to   { opacity: 1; transform: scale(1) translateY(0); }
              }
            `}</style>
            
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
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', opacity: 0.8 }}>View full journey information</p>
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
                    color: detailItem.approval_status === 'Approved' ? '#059669' : detailItem.approval_status === 'Disapproved' ? '#dc2626' : '#d97706'
                  }}>
                    {detailItem.approval_status || 'Pending'}
                  </span>
                </div>
                {detailItem.admin_remark && (
                  <div style={{ gridColumn: 'span 2', padding: '16px', backgroundColor: '#fffbeb', borderRadius: '16px', border: '1px solid #fef3c7' }}>
                    <label style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Admin Remark</label>
                    <div style={{ fontSize: '0.9rem', color: '#78350f', fontStyle: 'italic' }}>"{detailItem.admin_remark}"</div>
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

export default FacultyDashboard;

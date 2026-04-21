import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Eye, Briefcase, GraduationCap, Star, FileText } from "lucide-react";

function DepartmentFaculty() {
    const { deptId } = useParams();
    const navigate = useNavigate();
    const [faculty, setFaculty] = useState([]);
    const [deptName, setDeptName] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [badgeDetails, setBadgeDetails] = useState(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        // 1. Fetch department name independently
        fetch(`http://localhost:5000/api/departments/${deptId}`)
            .then(res => {
                if (!res.ok) throw new Error("Department not found");
                return res.json();
            })
            .then(data => setDeptName(data.dept_name))
            .catch(err => {
                console.error("Error fetching dept name:", err);
                setDeptName("Department");
            });

        // 2. Fetch faculty by department
        fetch(`http://localhost:5000/api/public/faculty/${deptId}`)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to fetch faculty list");
                return res.json();
            })
            .then((data) => {
                console.log("Faculty data received:", data);
                // Sort to bring HOD to the top
                const sortedFaculty = [...data].sort((a, b) => {
                    if (a.designation === "Head of Department") return -1;
                    if (b.designation === "Head of Department") return 1;
                    return 0;
                });
                setFaculty(sortedFaculty);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Error fetching faculty:", err);
                setError(err.message);
                setLoading(false);
            });
    }, [deptId]);

    const handleBadgeClick = async (faculty, badge) => {
        setBadgeDetails({ facultyName: faculty.name, badgeType: badge.type, year: badge.year, loading: true, items: [] });
        const fid = faculty.faculty_id;
        const type = (badge.type || "").toLowerCase();
        try {
            let items = [];
            if (type.includes("publisher") || type.includes("publication")) {
                const res = await fetch(`http://localhost:5000/api/publication/${fid}`);
                if (res.ok) { const d = await res.json(); items = d.map(p => ({ label: p.title, sub: p.journal_or_conference || "", year: p.year, type: p.type_name })); }
            } else if (type.includes("active") || type.includes("activity")) {
                const res = await fetch(`http://localhost:5000/api/activity/${fid}`);
                if (res.ok) { const d = await res.json(); items = d.map(a => ({ label: a.title, sub: a.organizer || "", year: a.year, type: a.type_name })); }
            } else if (type.includes("innovation") || type.includes("patent")) {
                const res = await fetch(`http://localhost:5000/api/patent/${fid}`);
                if (res.ok) { const d = await res.json(); items = d.map(p => ({ label: p.title, sub: p.patent_no || "", year: p.year, type: p.type_name })); }
            } else {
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
            setBadgeDetails(prev => ({ ...prev, loading: false, items }));
        } catch (e) {
            setBadgeDetails(prev => ({ ...prev, loading: false, items: [] }));
        }
    };

    return (
        <>
        <div
            style={{
                minHeight: "100vh",
                backgroundImage: "url('/college.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundAttachment: "fixed",
                position: "relative",
                color: "#ffffff",
                overflowX: "hidden"
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(0,0,0,0.65)"
                }}
            />

            <div
                onClick={() => navigate("/departments")}
                style={{
                    position: "absolute",
                    top: "25px",
                    left: "30px",
                    cursor: "pointer",
                    padding: "10px 22px",
                    background: "rgba(255,255,255,0.2)",
                    border: "1px solid rgba(255,255,255,0.4)",
                    borderRadius: "30px",
                    backdropFilter: "blur(10px)",
                    zIndex: 10,
                    fontSize: "14px",
                    fontWeight: 600,
                    transition: "0.3s"
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.3)"}
                onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
            >
                ← BACK
            </div>

            <div
                style={{
                    position: "relative",
                    zIndex: 1,
                    padding: "100px 20px 60px",
                    maxWidth: "1200px",
                    margin: "0 auto"
                }}
            >
                <h1 style={{
                    textAlign: "center",
                    marginBottom: "10px",
                    fontSize: "42px",
                    fontWeight: 700,
                    textShadow: "0 2px 10px rgba(0,0,0,0.3)"
                }}>
                    FACULTY MEMBERS
                </h1>
                <p style={{
                    textAlign: "center",
                    marginBottom: "60px",
                    fontSize: "1.4rem",
                    color: "#facc15",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "1px"
                }}>
                    {deptName}
                </p>

                {loading ? (
                    <div style={{ textAlign: "center", fontSize: "20px", marginTop: "40px" }}>Loading Faculty Data...</div>
                ) : error ? (
                    <div style={{ textAlign: "center", fontSize: "20px", marginTop: "40px", color: "#ffb3b3" }}>
                        Error: {error}
                    </div>
                ) : faculty.length === 0 ? (
                    <div style={{ textAlign: "center", fontSize: "20px", marginTop: "50px", background: "rgba(255,255,255,0.1)", padding: "40px", borderRadius: "20px", backdropFilter: "blur(10px)" }}>
                        No faculty found matching this department in the database.
                    </div>
                ) : (
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                            gap: "35px",
                            padding: "20px"
                        }}
                    >
                        {faculty.map((f) => (
                            <div
                                key={f.faculty_id}
                                style={{
                                    background: "rgba(255,255,255,0.12)",
                                    borderRadius: "24px",
                                    backdropFilter: "blur(12px)",
                                    border: "1px solid rgba(255,255,255,0.2)",
                                    padding: "30px",
                                    textAlign: "center",
                                    transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                                    position: "relative",
                                    overflow: "hidden",
                                    boxShadow: "0 10px 30px rgba(0,0,0,0.2)"
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = "translateY(-10px)";
                                    e.currentTarget.style.background = "rgba(255,255,255,0.18)";
                                    e.currentTarget.style.borderColor = "rgba(255,255,255,0.4)";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = "translateY(0)";
                                    e.currentTarget.style.background = "rgba(255,255,255,0.12)";
                                    e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)";
                                }}
                            >
                                {/* Photo Container */}
                                <div style={{
                                    width: "130px",
                                    height: "130px",
                                    margin: "0 auto 20px",
                                    borderRadius: "20px",
                                    overflow: "hidden",
                                    border: "4px solid rgba(250, 204, 21, 0.4)",
                                    boxShadow: "0 8px 16px rgba(0,0,0,0.2)"
                                }}>
                                    {f.profile_photo ? (
                                        <img
                                            src={f.profile_photo}
                                            alt={f.name}
                                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                e.target.nextSibling.style.display = 'flex';
                                            }}
                                        />
                                    ) : null}
                                    <div style={{
                                        width: "100%",
                                        height: "100%",
                                        background: "linear-gradient(135deg, #0b1c2d 0%, #1a2e42 100%)",
                                        color: "#facc15",
                                        display: f.profile_photo ? "none" : "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "48px",
                                        fontWeight: 800
                                    }}>
                                        {f.name.charAt(0)}
                                    </div>
                                </div>

                                {f.badges && f.badges.length > 0 && (
                                    <div style={{
                                        position: "absolute",
                                        top: "10px",
                                        right: "12px",
                                        zIndex: 3,
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.4))",
                                        animation: "float 4s ease-in-out infinite"
                                    }}>
                                        {/* Red Ribbons */}
                                        <div style={{
                                            position: "absolute",
                                            top: "18px",
                                            display: "flex",
                                            gap: "4px",
                                            zIndex: 1
                                        }}>
                                            <div style={{
                                                width: "14px",
                                                height: "28px",
                                                background: "linear-gradient(180deg, #ef4444 0%, #991b1b 100%)",
                                                clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 50% 80%, 0% 100%)",
                                                transform: "rotate(-15deg)"
                                            }}></div>
                                            <div style={{
                                                width: "14px",
                                                height: "28px",
                                                background: "linear-gradient(180deg, #ef4444 0%, #991b1b 100%)",
                                                clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 50% 80%, 0% 100%)",
                                                transform: "rotate(15deg)"
                                            }}></div>
                                        </div>

                                        {/* Gold Circle Medal */}
                                        <div style={{
                                            width: "42px",
                                            height: "42px",
                                            background: "radial-gradient(circle at 30% 30%, #fbbf24, #d97706)",
                                            borderRadius: "50%",
                                            border: "3px solid #fef3c7",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            position: "relative",
                                            zIndex: 2,
                                            boxShadow: "inset 0 0 10px rgba(0,0,0,0.3)"
                                        }}>
                                            <Star size={24} fill="white" color="white" />
                                        </div>
                                    </div>
                                )}

                                <h3 style={{ fontSize: "22px", marginBottom: "6px", color: "white", fontWeight: 700, position: "relative", display: "inline-block" }}>
                                    {f.name}
                                    {f.designation === "Head of Department" && (
                                        <span style={{
                                            position: "absolute",
                                            top: "-15px",
                                            right: "-45px",
                                            background: "#facc15",
                                            color: "#0b1c2d",
                                            fontSize: "10px",
                                            padding: "2px 8px",
                                            borderRadius: "10px",
                                            fontWeight: "800",
                                            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                            textTransform: "uppercase",
                                            letterSpacing: "0.5px"
                                        }}>
                                            HOD
                                        </span>
                                    )}
                                </h3>
                                <p style={{ fontSize: "15px", color: f.designation === "Head of Department" ? "#facc15" : "#cbd5e1", fontWeight: 600, marginBottom: "20px", opacity: 0.9 }}>{f.designation}</p>

                                <button
                                    onClick={() => navigate(`/faculty-details/${f.faculty_id}`)}
                                    style={{
                                        padding: "12px 28px",
                                        background: "rgba(255,255,255,0.25)",
                                        border: "1px solid rgba(255,255,255,0.4)",
                                        borderRadius: "15px",
                                        color: "white",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "10px",
                                        fontSize: "14px",
                                        fontWeight: 700,
                                        transition: "0.3s",
                                        width: "100%",
                                        marginBottom: "10px"
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = "#facc15";
                                        e.currentTarget.style.color = "#0b1c2d";
                                        e.currentTarget.style.borderColor = "#facc15";
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = "rgba(255,255,255,0.25)";
                                        e.currentTarget.style.color = "white";
                                        e.currentTarget.style.borderColor = "rgba(255,255,255,0.4)";
                                    }}
                                >
                                    <Eye size={18} /> View Profile
                                </button>

                                {f.certificate_url && (
                                    <button
                                        onClick={() => window.open(f.certificate_url, '_blank')}
                                        style={{
                                            padding: "12px 28px",
                                            background: "rgba(250, 204, 21, 0.15)",
                                            border: "1px solid rgba(250, 204, 21, 0.4)",
                                            borderRadius: "15px",
                                            color: "#facc15",
                                            cursor: "pointer",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "10px",
                                            fontSize: "14px",
                                            fontWeight: 700,
                                            transition: "0.3s",
                                            width: "100%",
                                            marginBottom: "15px"
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "rgba(250, 204, 21, 0.25)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "rgba(250, 204, 21, 0.15)";
                                        }}
                                    >
                                        <FileText size={18} /> View Certificate
                                    </button>
                                )}

                                {f.badges && f.badges.length > 0 && (
                                    <button
                                        onClick={() => handleBadgeClick(f, f.badges[0])}
                                        style={{
                                            fontSize: "10px",
                                            color: "#0b1c2d",
                                            fontWeight: "900",
                                            background: "linear-gradient(90deg, #fbbf24, #facc15, #fbbf24)",
                                            backgroundSize: "200% auto",
                                            animation: "shimmer 2s linear infinite",
                                            padding: "10px 16px",
                                            borderRadius: "14px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "10px",
                                            boxShadow: "0 10px 20px rgba(234, 179, 8, 0.4), inset 0 0 10px rgba(255,255,255,0.5)",
                                            textTransform: "uppercase",
                                            letterSpacing: "1px",
                                            width: "100%",
                                            border: "1px solid rgba(255,255,255,0.3)",
                                            cursor: "pointer"
                                        }}
                                    >
                                        <Star size={16} fill="#0b1c2d" color="#0b1c2d" />
                                        <span>{f.badges[0].type}</span>
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* Badge Details Popup */}
        {badgeDetails && (
            <div
                onClick={() => setBadgeDetails(null)}
                style={{
                    position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.7)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    zIndex: 9999, padding: "20px"
                }}
            >
                <div
                    onClick={e => e.stopPropagation()}
                    style={{
                        background: "white", borderRadius: "20px",
                        maxWidth: "600px", width: "100%", maxHeight: "80vh",
                        display: "flex", flexDirection: "column",
                        boxShadow: "0 25px 60px rgba(0,0,0,0.4)"
                    }}
                >
                    {/* Header */}
                    <div style={{ padding: "24px 28px 16px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                            <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0b1c2d", marginBottom: "4px" }}>🏅 {badgeDetails.badgeType}</div>
                            <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>{badgeDetails.facultyName} &nbsp;·&nbsp; {badgeDetails.year}</div>
                        </div>
                        <button onClick={() => setBadgeDetails(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.8rem", color: "#9ca3af", lineHeight: 1 }}>×</button>
                    </div>

                    {/* Body */}
                    <div style={{ overflowY: "auto", padding: "20px 28px", flex: 1 }}>
                        {badgeDetails.loading ? (
                            <div style={{ textAlign: "center", padding: "40px", color: "#6b7280", fontSize: "1rem" }}>⏳ Loading contributions...</div>
                        ) : badgeDetails.items.length === 0 ? (
                            <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>No contributions found.</div>
                        ) : (
                            <>
                                {/* Summary banner */}
                                <div style={{
                                    background: "linear-gradient(135deg, #0b1c2d, #1a3a52)",
                                    borderRadius: "12px", padding: "16px 20px", marginBottom: "20px",
                                    color: "white", display: "flex", alignItems: "center", gap: "16px"
                                }}>
                                    <div style={{ fontSize: "2.5rem" }}>📊</div>
                                    <div>
                                        <div style={{ fontSize: "0.72rem", opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.08em" }}>Total Contributions</div>
                                        <div style={{ fontSize: "2rem", fontWeight: 800 }}>{badgeDetails.items.length}</div>
                                    </div>
                                    <div style={{ marginLeft: "auto", textAlign: "right" }}>
                                        <div style={{ fontSize: "0.72rem", opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.08em" }}>Badge</div>
                                        <div style={{ fontSize: "0.95rem", fontWeight: 700 }}>{badgeDetails.badgeType}</div>
                                    </div>
                                </div>
                                {/* List */}
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {badgeDetails.items.map((item, idx) => (
                                        <div key={idx} style={{
                                            padding: "14px 16px", borderRadius: "10px",
                                            border: "1px solid #e5e7eb", backgroundColor: "#fafafa",
                                            display: "flex", gap: "14px", alignItems: "flex-start"
                                        }}>
                                            <div style={{
                                                minWidth: "28px", height: "28px", borderRadius: "50%",
                                                background: "#0b1c2d", color: "white",
                                                display: "flex", alignItems: "center", justifyContent: "center",
                                                fontSize: "0.75rem", fontWeight: 700, flexShrink: 0
                                            }}>{idx + 1}</div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontWeight: 600, color: "#111827", fontSize: "0.9rem", marginBottom: "4px" }}>{item.label}</div>
                                                {item.sub && <div style={{ fontSize: "0.78rem", color: "#6b7280", marginBottom: "6px" }}>{item.sub}</div>}
                                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                                    <span style={{ padding: "2px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: 600, background: "#e0f2fe", color: "#0369a1" }}>{item.type}</span>
                                                    <span style={{ padding: "2px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: 600, background: "#f0fdf4", color: "#166534" }}>{item.year}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div style={{ padding: "16px 28px", borderTop: "1px solid #f3f4f6", display: "flex", justifyContent: "flex-end" }}>
                        <button
                            onClick={() => setBadgeDetails(null)}
                            style={{
                                padding: "10px 24px", borderRadius: "10px",
                                border: "1.5px solid #e5e7eb", background: "white",
                                color: "#374151", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer"
                            }}
                        >Close</button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}

export default DepartmentFaculty;

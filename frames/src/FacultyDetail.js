import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Mail, Briefcase, GraduationCap, Award, BookOpen, Clock, Calendar, FileText, QrCode, X, Star, Layers } from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';

// Add custom scrollbar styles
const scrollbarStyles = `
    .custom-scrollbar::-webkit-scrollbar {
        width: 8px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
        background: rgba(250, 204, 21, 0.5);
        border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: rgba(250, 204, 21, 0.7);
    }
`;

// Inject styles
if (typeof document !== 'undefined') {
    const styleElement = document.createElement('style');
    styleElement.textContent = scrollbarStyles;
    if (!document.head.querySelector('style[data-scrollbar="custom"]')) {
        styleElement.setAttribute('data-scrollbar', 'custom');
        document.head.appendChild(styleElement);
    }
}

// Helper function to validate URL
const isValidUrl = (string) => {
    try {
        const url = new URL(string);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch (_) {
        return false;
    }
};

function FacultyDetail() {
    const { facultyId } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [qrModal, setQrModal] = useState({ show: false, url: '', title: '' });
    const [detailModal, setDetailModal] = useState({ show: false, item: null, type: '' });
    const [timeline, setTimeline] = useState([]);
    const [showTimeline, setShowTimeline] = useState(false);

    useEffect(() => {
        // Fetch profile
        fetch(`http://localhost:5000/api/public/faculty/details/${facultyId}`)
            .then((res) => res.json())
            .then((data) => {
                setData(data);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Error fetching faculty details:", err);
                setLoading(false);
            });

        // Fetch timeline
        fetch(`http://localhost:5000/api/public/faculty/timeline/${facultyId}`)
            .then(res => res.json())
            .then(data => setTimeline(data))
            .catch(err => console.error("Error fetching timeline:", err));
    }, [facultyId]);

    if (loading) {
        return (
            <div style={{
                minHeight: "100vh", background: "#0b1c2d", color: "white",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px"
            }}>
                Loading Faculty Profile...
            </div>
        );
    }

    if (!data) return <div style={{ textAlign: "center", padding: "100px", color: "white", background: "#0b1c2d", minHeight: "100vh" }}>Faculty not found.</div>;

    const { info, profile, publications, patents, activities } = data;

    return (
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
                    background: "rgba(0,0,0,0.75)"
                }}
            />

            <div
                onClick={() => navigate(-1)}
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
                    fontWeight: 600
                }}
            >
                ← BACK
            </div>

            <div
                style={{
                    position: "relative",
                    zIndex: 1,
                    padding: "80px 20px 100px",
                    maxWidth: "1000px",
                    margin: "0 auto"
                }}
            >
                {/* Header Section */}
                <div style={{
                    background: "rgba(255,255,255,0.1)",
                    borderRadius: "32px",
                    backdropFilter: "blur(20px)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    padding: "40px",
                    marginBottom: "40px",
                    display: "flex",
                    flexDirection: window.innerWidth < 768 ? "column" : "row",
                    alignItems: "center",
                    gap: "40px"
                }}>
                    <div style={{
                        width: "200px",
                        height: "200px",
                        borderRadius: "28px",
                        overflow: "hidden",
                        border: "5px solid rgba(250, 204, 21, 0.4)",
                        boxShadow: "0 15px 35px rgba(0,0,0,0.3)"
                    }}>
                        {profile.profile_photo ? (
                            <img src={profile.profile_photo} alt={info.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                            <div style={{
                                width: "100%", height: "100%", background: "#0b1c2d", color: "#facc15",
                                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "64px", fontWeight: 700
                            }}>
                                {info.name.charAt(0)}
                            </div>
                        )}
                    </div>

                    <div style={{ flex: 1, textAlign: window.innerWidth < 768 ? "center" : "left" }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: window.innerWidth < 768 ? 'center' : 'flex-start', gap: '15px', marginBottom: '5px' }}>
                            <h1 style={{ fontSize: "40px", fontWeight: 700, margin: 0 }}>{info.name}</h1>
                            {info.status && (
                                <span style={{
                                    padding: '4px 12px',
                                    borderRadius: '20px',
                                    fontSize: '0.8rem',
                                    fontWeight: '700',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    backgroundColor: info.status === 'Active' ? '#d1fae5' : info.status === 'Inactive' ? '#fee2e2' : '#dbeafe',
                                    color: info.status === 'Active' ? '#065f46' : info.status === 'Inactive' ? '#991b1b' : '#1e40af',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                }}>
                                    {info.status}
                                </span>
                            )}
                        </div>
                        <p style={{ fontSize: "20px", color: "#facc15", fontWeight: 600, marginBottom: "20px" }}>{info.designation}</p>

                        {data.badges && data.badges.length > 0 && (
                            <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '12px',
                                background: 'linear-gradient(90deg, #fbbf24, #facc15, #fbbf24)',
                                backgroundSize: '200% auto',
                                animation: 'shimmer 3s linear infinite',
                                color: '#0b1c2d',
                                padding: '10px 24px',
                                borderRadius: '14px',
                                fontWeight: '900',
                                fontSize: '0.9rem',
                                marginBottom: '25px',
                                textTransform: 'uppercase',
                                letterSpacing: '1px',
                                boxShadow: '0 10px 25px rgba(245, 158, 11, 0.4), inset 0 0 10px rgba(255,255,255,0.4)',
                                border: '1px solid rgba(255,255,255,0.3)'
                            }}>
                                <Star size={20} fill="#0b1c2d" color="#0b1c2d" />
                                ACHIEVEMENT: {data.badges[0].type}
                            </div>
                        )}

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", textAlign: "left", marginBottom: '25px' }}>
                            <div style={smallInfo}><Briefcase size={16} /> {info.department}</div>
                            <div style={smallInfo}><GraduationCap size={16} /> {info.qualification}</div>
                            <div style={smallInfo}><Clock size={16} /> {info.experience} Years Exp.</div>
                            <div style={smallInfo}><Mail size={16} /> {info.college_mail}</div>
                        </div>

                        {/* ACTION BUTTONS */}
                        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                            <button
                                onClick={() => setShowTimeline(true)}
                                style={{
                                    padding: '12px 28px',
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '2px solid #facc15',
                                    borderRadius: '30px',
                                    color: '#facc15',
                                    fontSize: '15px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#facc15';
                                    e.currentTarget.style.color = '#0b1c2d';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                                    e.currentTarget.style.color = '#facc15';
                                }}
                            >
                                <Clock size={18} /> View Journey
                            </button>

                            {info.certificate_url && (
                                <button
                                    onClick={() => window.open(info.certificate_url, '_blank')}
                                    style={{
                                        padding: '12px 28px',
                                        background: 'rgba(250, 204, 21, 0.1)',
                                        border: '2px solid rgba(250, 204, 21, 0.4)',
                                        borderRadius: '30px',
                                        color: '#facc15',
                                        fontSize: '15px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        transition: 'all 0.3s ease',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = 'rgba(250, 204, 21, 0.2)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'rgba(250, 204, 21, 0.1)';
                                    }}
                                >
                                    <FileText size={18} /> View Certificate
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Biography Section */}
                {profile.bio && (
                    <div style={sectionCard}>
                        <h2 style={sectionTitle}>Biography</h2>
                        <p style={{ lineHeight: "1.8", color: "rgba(255,255,255,0.85)", fontSize: "1.05rem", whiteSpace: "pre-wrap" }}>
                            {profile.bio}
                        </p>
                    </div>
                )}

                {/* Research Interests Section */}
                {profile.research_interest && (
                    <div style={sectionCard}>
                        <h2 style={sectionTitle}>Research Interests</h2>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                            {profile.research_interest.split(',').map((item, idx) => (
                                <span key={idx} style={{
                                    padding: "8px 20px",
                                    background: "rgba(250, 204, 21, 0.15)",
                                    border: "1px solid rgba(250, 204, 21, 0.3)",
                                    borderRadius: "100px",
                                    color: "#facc15",
                                    fontSize: "0.9rem",
                                    fontWeight: 500
                                }}>
                                    {item.trim()}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {publications.length > 0 && (
                    <div style={sectionCard}>
                        <h2 style={sectionTitle}>Publications</h2>
                        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                            {publications.map((pub, idx) => (
                                <div
                                    key={idx}
                                    style={{ ...itemCard, cursor: 'pointer' }}
                                    onClick={() => setDetailModal({ show: true, item: pub, type: 'Publication' })}
                                >
                                    <h4 style={{ fontSize: "1.1rem", marginBottom: "8px", color: "white" }}>{pub.title}</h4>
                                    <div style={{ display: "flex", gap: "20px", fontSize: "0.9rem", color: "rgba(255,255,255,0.6)" }}>
                                        <span><Calendar size={14} /> {pub.year}</span>
                                        <span><FileText size={14} /> {pub.type}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: '15px', marginTop: '12px', flexWrap: 'wrap' }}>
                                        {pub.link && pub.link.trim() !== '' && isValidUrl(pub.link) && !pub.link.includes('example.com') && (
                                            <>
                                                <a href={pub.link} target="_blank" rel="noreferrer" style={{
                                                    display: "inline-flex", alignItems: 'center', gap: '6px', color: "#facc15", textDecoration: "none", fontSize: "0.9rem", fontWeight: 600
                                                }}>View Article →</a>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setQrModal({ show: true, url: pub.link, title: pub.title });
                                                    }}
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        background: 'rgba(250, 204, 21, 0.15)',
                                                        border: '1px solid rgba(250, 204, 21, 0.3)',
                                                        color: '#facc15',
                                                        padding: '6px 14px',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        fontSize: '0.9rem',
                                                        fontWeight: 600,
                                                        transition: 'all 0.2s'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.background = 'rgba(250, 204, 21, 0.25)';
                                                        e.currentTarget.style.borderColor = 'rgba(250, 204, 21, 0.5)';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.background = 'rgba(250, 204, 21, 0.15)';
                                                        e.currentTarget.style.borderColor = 'rgba(250, 204, 21, 0.3)';
                                                    }}
                                                >
                                                    <QrCode size={16} /> View QR
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Patents Section */}
                {patents && patents.length > 0 && (
                    <div style={sectionCard}>
                        <h2 style={sectionTitle}>Patents</h2>
                        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                            {patents.map((pat, idx) => (
                                <div
                                    key={idx}
                                    style={{ ...itemCard, cursor: 'pointer' }}
                                    onClick={() => setDetailModal({ show: true, item: pat, type: 'Patent' })}
                                >
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                                        <div style={{
                                            width: '44px', height: '44px', background: 'rgba(167, 139, 250, 0.15)',
                                            border: '1px solid rgba(167, 139, 250, 0.3)',
                                            borderRadius: '12px', display: 'flex', alignItems: 'center',
                                            justifyContent: 'center', color: '#a78bfa', flexShrink: 0
                                        }}>
                                            <Layers size={20} />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <h4 style={{ fontSize: '1.05rem', marginBottom: '8px', color: 'white', fontWeight: 700 }}>{pat.title}</h4>
                                            <div style={{ display: 'flex', gap: '18px', fontSize: '0.88rem', color: 'rgba(255,255,255,0.6)', flexWrap: 'wrap', marginBottom: '6px' }}>
                                                <span><Calendar size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />{pat.year}</span>
                                                <span><Layers size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />{pat.type}</span>
                                                {pat.patent_no && <span style={{ color: '#a78bfa', fontWeight: 600 }}>#{pat.patent_no}</span>}
                                            </div>
                                            {pat.status && (
                                                <span style={{
                                                    display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700,
                                                    background: pat.status === 'Granted' ? 'rgba(34,197,94,0.15)' : 'rgba(250,204,21,0.12)',
                                                    color: pat.status === 'Granted' ? '#4ade80' : '#facc15',
                                                    border: pat.status === 'Granted' ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(250,204,21,0.3)'
                                                }}>
                                                    {pat.status}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Activities Section */}
                {activities.length > 0 && (
                    <div style={sectionCard}>
                        <h2 style={sectionTitle}>Activities & Achievements</h2>
                        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                            {activities.map((act, idx) => (
                                <div
                                    key={idx}
                                    style={{
                                        padding: "15px 0", borderBottom: idx === activities.length - 1 ? "none" : "1px solid rgba(255,255,255,0.1)",
                                        display: "flex", gap: "15px", cursor: 'pointer'
                                    }}
                                    onClick={() => setDetailModal({ show: true, item: act, type: 'Activity' })}
                                >
                                    <div style={{
                                        width: "40px", height: "40px", background: "rgba(255,255,255,0.1)", borderRadius: "10px",
                                        display: "flex", alignItems: "center", justifyContent: "center", color: "#facc15"
                                    }}>
                                        <Award size={20} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h4 style={{ fontSize: "1rem", color: "white" }}>{act.title}</h4>
                                        <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.6)" }}>{act.activity_type} | {act.organizer} | {act.year}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* QR Code Modal */}
            {showTimeline && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(5, 10, 20, 0.95)',
                    backdropFilter: 'blur(20px)',
                    zIndex: 10000,
                    padding: '60px 20px',
                    overflowY: 'auto'
                }}>
                    <button
                        onClick={() => setShowTimeline(false)}
                        style={{
                            position: 'fixed',
                            top: '25px',
                            right: '30px',
                            background: 'rgba(255,255,255,0.1)',
                            border: 'none',
                            borderRadius: '50%',
                            width: '45px',
                            height: '45px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 10001
                        }}
                    >
                        <X size={24} color="white" />
                    </button>

                    <h2 style={{ textAlign: 'center', color: '#facc15', fontSize: '36px', fontWeight: 800, marginBottom: '60px', letterSpacing: '1px' }}>
                        THE ACADEMIC JOURNEY
                    </h2>

                    <div style={{ position: 'relative', maxWidth: '900px', margin: '0 auto', paddingBottom: '100px' }}>
                        {/* Central Vertical Line */}
                        <div style={{
                            position: 'absolute',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '6px',
                            height: '100%',
                            background: 'rgba(255,255,255,0.15)',
                            borderRadius: '10px'
                        }} />

                        {timeline.length === 0 && (
                            <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', paddingTop: '100px' }}>No journey data found.</p>
                        )}

                        {timeline.map((event, idx) => {
                            const isEven = idx % 2 === 0;
                            const colors = ['#6366f1', '#a855f7', '#ec4899', '#ef4444', '#f97316', '#facc15'];
                            const color = colors[idx % colors.length];

                            return (
                                <div key={idx} style={{
                                    display: 'flex',
                                    justifyContent: isEven ? 'flex-start' : 'flex-end',
                                    alignItems: 'center',
                                    position: 'relative',
                                    marginBottom: '80px',
                                    width: '100%',
                                    animation: `fadeIn 0.5s ease-out forwards ${idx * 0.1}s`,
                                    opacity: 0
                                }}>
                                    {/* Event Node Circle */}
                                    <div style={{
                                        position: 'absolute',
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        width: '60px',
                                        height: '60px',
                                        borderRadius: '50%',
                                        background: color,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        fontWeight: 800,
                                        fontSize: '14px',
                                        boxShadow: `0 0 20px ${color}66`,
                                        zIndex: 2,
                                        border: '4px solid #0b1c2d'
                                    }}>
                                        {event.year}
                                    </div>

                                    {/* Content Card */}
                                    <div style={{
                                        width: '42%',
                                        padding: '25px',
                                        background: 'rgba(255,255,255,0.05)',
                                        borderRadius: '24px',
                                        border: `1px solid ${color}44`,
                                        textAlign: isEven ? 'right' : 'left',
                                        backdropFilter: 'blur(10px)',
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                                        position: 'relative'
                                    }}>
                                        {/* Connecting Line to Central Node */}
                                        <div style={{
                                            position: 'absolute',
                                            top: '50%',
                                            [isEven ? 'right' : 'left']: '-30px',
                                            width: '30px',
                                            height: '2px',
                                            background: color,
                                            transform: 'translateY(-50%)'
                                        }} />

                                        <span style={{
                                            fontSize: '10px',
                                            fontWeight: 800,
                                            textTransform: 'uppercase',
                                            color: color,
                                            letterSpacing: '1px',
                                            marginBottom: '8px',
                                            display: 'block'
                                        }}>{event.category}</span>
                                        <h4 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 10px 0', color: 'white' }}>{event.title}</h4>
                                        <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.7)', margin: 0, lineHeight: '1.5' }}>{event.description}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* QR Code Modal */}
            {qrModal.show && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.85)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    padding: '20px'
                }} onClick={() => setQrModal({ show: false, url: '', title: '' })}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        padding: '40px',
                        maxWidth: '450px',
                        width: '100%',
                        position: 'relative',
                        textAlign: 'center'
                    }} onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => setQrModal({ show: false, url: '', title: '' })}
                            style={{
                                position: 'absolute',
                                top: '15px',
                                right: '15px',
                                background: 'rgba(0,0,0,0.1)',
                                border: 'none',
                                borderRadius: '50%',
                                width: '35px',
                                height: '35px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.2)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.1)'}
                        >
                            <X size={20} color="#0b1c2d" />
                        </button>
                        <h3 style={{ color: '#0b1c2d', marginBottom: '10px', fontSize: '1.3rem', fontWeight: 700 }}>Scan QR Code</h3>
                        <p style={{ color: '#6b7280', marginBottom: '25px', fontSize: '0.9rem' }}>{qrModal.title}</p>
                        <div style={{ background: '#f9fafb', padding: '25px', borderRadius: '16px', display: 'inline-block' }}>
                            <QRCodeSVG value={qrModal.url} size={256} level="H" />
                        </div>
                        <p style={{ marginTop: '20px', fontSize: '0.85rem', color: '#9ca3af' }}>Scan with your phone to open the publication</p>
                    </div>
                </div>
            )}

            {/* Contribution Detail Modal */}
            {detailModal.show && detailModal.item && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 10001, padding: '20px'
                }} onClick={() => setDetailModal({ ...detailModal, show: false })}>
                    <div style={{
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        backdropFilter: 'blur(30px)',
                        borderRadius: '32px',
                        padding: '40px',
                        maxWidth: '600px',
                        width: '100%',
                        position: 'relative',
                        color: 'white',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                    }} onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => setDetailModal({ ...detailModal, show: false })}
                            style={{
                                position: 'absolute', top: '25px', right: '25px',
                                background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%',
                                width: '40px', height: '40px', display: 'flex', alignItems: 'center',
                                justifyContent: 'center', cursor: 'pointer'
                            }}
                        >
                            <X size={20} color="white" />
                        </button>

                        <div style={{ marginBottom: '30px' }}>
                            <span style={{
                                fontSize: '10px', fontWeight: 800, textTransform: 'uppercase',
                                color: '#facc15', letterSpacing: '1.5px', background: 'rgba(250, 204, 21, 0.1)',
                                padding: '4px 12px', borderRadius: '20px', marginBottom: '15px', display: 'inline-block'
                            }}>
                                {detailModal.type} Details
                            </span>
                            <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '10px 0', lineHeight: '1.4' }}>{detailModal.item.title}</h2>
                        </div>

                        <div 
                            className="custom-scrollbar"
                            style={{ 
                                display: 'grid', 
                                gridTemplateColumns: '1fr 1fr', 
                                gap: '25px', 
                                maxHeight: '50vh', 
                                overflowY: 'auto',
                                paddingRight: '5px',
                                scrollbarWidth: 'thin',
                                scrollbarColor: 'rgba(250, 204, 21, 0.5) rgba(255,255,255,0.1)'
                            }}>
                            <DetailField label="Type" value={detailModal.item.type || detailModal.item.activity_type} icon={<Award size={16} />} />
                            <DetailField label="Year" value={detailModal.item.year} icon={<Calendar size={16} />} />

                            {detailModal.type === 'Publication' ? (
                                <>
                                    <DetailField label="Journal/Conference" value={detailModal.item.journal_or_conference} icon={<BookOpen size={16} />} fullWidth />
                                    <DetailField label="ISSN/ISBN" value={detailModal.item.issn_isbn} icon={<FileText size={16} />} />
                                    <DetailField label="Authors" value={detailModal.item.authors} icon={<Star size={16} />} />
                                    {detailModal.item.link && (
                                        <div style={{ gridColumn: 'span 2' }}>
                                            <p style={detailLabelStyle}>Reference Link</p>
                                            <a href={detailModal.item.link.includes('example.com') ? `/paper-dummy?title=${encodeURIComponent(detailModal.item.title || '')}&authors=${encodeURIComponent(detailModal.item.authors || '')}&journal=${encodeURIComponent(detailModal.item.journal_or_conference || '')}&year=${encodeURIComponent(detailModal.item.year || '')}` : detailModal.item.link} target="_blank" rel="noreferrer" style={{ color: '#facc15', textDecoration: 'none', fontWeight: 600, wordBreak: 'break-all' }}>
                                                {detailModal.item.link.includes('example.com') ? 'View Paper' : detailModal.item.link}
                                            </a>
                                        </div>
                                    )}
                                </>
                            ) : detailModal.type === 'Patent' ? (
                                <>
                                    <DetailField label="Patent No" value={detailModal.item.patent_no} icon={<Layers size={16} />} />
                                    <DetailField label="Status" value={detailModal.item.status} icon={<Star size={16} />} />
                                    <DetailField label="Application Date" value={detailModal.item.application_date} icon={<Calendar size={16} />} />
                                    <DetailField label="Type" value={detailModal.item.type} icon={<Award size={16} />} />
                                    {detailModal.item.certificate_url && (
                                        <DetailField
                                            label="Certificate"
                                            value="View Document"
                                            icon={<FileText size={16} />}
                                            isLink
                                            link={detailModal.item.certificate_url}
                                        />
                                    )}
                                </>
                            ) : (
                                <>
                                    <DetailField label="Organizer" value={detailModal.item.organizer} icon={<Briefcase size={16} />} fullWidth />
                                    <DetailField label="Venue" value={detailModal.item.venue} icon={<FileText size={16} />} />
                                    <DetailField label="Duration" value={detailModal.item.duration} icon={<Clock size={16} />} />
                                    {detailModal.item.patent_no && (
                                        <>
                                            <DetailField label="Patent No" value={detailModal.item.patent_no} icon={<Award size={16} />} />
                                            <DetailField label="Status" value={detailModal.item.status} icon={<Star size={16} />} />
                                            <DetailField label="App. Date" value={detailModal.item.application_date} icon={<Calendar size={16} />} />
                                        </>
                                    )}
                                    {detailModal.item.award_name && (
                                        <>
                                            <DetailField label="Award Name" value={detailModal.item.award_name} icon={<Award size={16} />} fullWidth />
                                            <DetailField label="Awarded By" value={detailModal.item.awarded_by} icon={<Briefcase size={16} />} />
                                            <DetailField label="Date" value={detailModal.item.award_date} icon={<Calendar size={16} />} />
                                        </>
                                    )}
                                    {detailModal.item.certificate_url && (
                                        <DetailField
                                            label="Certificate"
                                            value="View Document"
                                            icon={<FileText size={16} />}
                                            isLink
                                            link={detailModal.item.certificate_url}
                                        />
                                    )}
                                </>
                            )}

                            <div style={{ gridColumn: 'span 2', marginTop: '10px', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
                                <p style={detailLabelStyle}>Description</p>
                                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', lineHeight: '1.6', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                    {detailModal.item.description || 'No additional description provided.'}
                                </div>
                            </div>

                        </div>

                        <div style={{ marginTop: '40px', display: 'flex', gap: '15px' }}>
                            <button
                                onClick={() => setDetailModal({ ...detailModal, show: false })}
                                style={{
                                    flex: 1, padding: '14px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.2)',
                                    background: 'rgba(255,255,255,0.05)', color: 'white', fontWeight: 600, cursor: 'pointer'
                                }}
                            >
                                Close
                            </button>
                            {detailModal.item.link && detailModal.item.link.trim() !== '' && isValidUrl(detailModal.item.link) && !detailModal.item.link.includes('example.com') && (
                                <button
                                    onClick={() => window.open(detailModal.item.link, '_blank')}
                                    style={{
                                        flex: 2, padding: '14px', borderRadius: '16px', border: 'none',
                                        background: '#facc15', color: '#0b1c2d', fontWeight: 700, cursor: 'pointer'
                                    }}
                                >
                                    View Full Resource
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const DetailField = ({ label, value, icon, fullWidth, isLink, link }) => (
    <div style={{ gridColumn: fullWidth ? 'span 2' : 'span 1' }}>
        <p style={detailLabelStyle}>{label}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>
            {icon}
            {isLink && link ? (
                <a href={link} target="_blank" rel="noreferrer" style={{ color: '#facc15', textDecoration: 'none', borderBottom: '1px dashed #facc15' }}>
                    {value} →
                </a>
            ) : (
                value || 'N/A'
            )}
        </div>
    </div>
);

const detailLabelStyle = {
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: '1px',
    marginBottom: '6px'
};

const smallInfo = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "0.9rem",
    color: "rgba(255,255,255,0.7)",
    fontWeight: 500
};

const sectionCard = {
    background: "rgba(255,255,255,0.08)",
    borderRadius: "28px",
    backdropFilter: "blur(15px)",
    border: "1px solid rgba(255,255,255,0.15)",
    padding: "35px",
    marginBottom: "30px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.1)"
};

const sectionTitle = {
    fontSize: "24px",
    fontWeight: 700,
    marginBottom: "25px",
    color: "white",
    borderLeft: "4px solid #facc15",
    paddingLeft: "15px"
};

const itemCard = {
    background: "rgba(255,255,255,0.05)",
    padding: "20px",
    borderRadius: "18px",
    border: "1px solid rgba(255,255,255,0.1)"
};

const cardButtonStyle = {
    display: "inline-flex",
    alignItems: 'center',
    gap: '6px',
    background: 'rgba(250, 204, 21, 0.15)',
    border: '1px solid rgba(250, 204, 21, 0.3)',
    color: '#facc15',
    padding: '6px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 600,
    transition: 'all 0.2s',
    outline: 'none'
};

export default FacultyDetail;
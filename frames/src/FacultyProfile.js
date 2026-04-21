import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

function FacultyProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [faculty, setFaculty] = useState(null);
  const [publications, setPublications] = useState([]);
  const [activities, setActivities] = useState([]);
  const [qrCodes, setQrCodes] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`http://127.0.0.1:5000/api/faculty/${id}`)
      .then((res) => res.json())
      .then((data) => setFaculty(data))
      .catch(() => setError("Failed to load faculty profile"));

    fetch(`http://127.0.0.1:5000/api/publication/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setPublications(data);

        data.forEach((pub) => {
          const pubId = pub.pub_id || pub.id;
          fetch(`http://127.0.0.1:5000/api/publication/${pubId}/qr`)
            .then((res) => res.json())
            .then((qrData) => {
              setQrCodes((prev) => ({
                ...prev,
                [pubId]: qrData.qr_file || qrData.qr_file_name || qrData.file
              }));
            })
            .catch(() => {
              // ignore missing QR or network error for individual publication
            });
        });
      })
      .catch(() => setError("Failed to load publications"));

    fetch(`http://127.0.0.1:5000/api/activity/${id}`)
      .then((res) => res.json())
      .then((data) => setActivities(data))
      .catch(() => {
        // ignore activities load failure
      });
  }, [id]);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundImage: "url('/college.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        position: "relative",
        color: "#ffffff"
      }}
    >
      {/* overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.6)"
        }}
      />

      {/* BACK */}
      <div
        onClick={() =>
          navigate("/", { state: { scrollTo: "section2" } })
        }
        style={{
          position: "absolute",
          top: "25px",
          left: "30px",
          cursor: "pointer",
          padding: "10px 18px",
          background: "rgba(255,255,255,0.25)",
          border: "1px solid rgba(255,255,255,0.6)",
          borderRadius: "25px",
          backdropFilter: "blur(6px)",
          zIndex: 5
        }}
      >
        ← Back
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          padding: "70px"
        }}
      >
        {error && <p style={{ color: "#ffb3b3" }}>{error}</p>}
        {!faculty && !error && <p>Loading profile...</p>}

        {faculty && (
          <>
            {/* FACULTY INFO */}
            <div style={glassBox}>
              <h1>{faculty.name}</h1>
              <p><strong>Email:</strong> {faculty.email}</p>
              <p><strong>Department:</strong> {faculty.department}</p>
              <p><strong>Designation:</strong> {faculty.designation}</p>
              <p><strong>Qualification:</strong> {faculty.qualification}</p>
              <p><strong>Specialization:</strong> {faculty.specialization}</p>
              <p><strong>Bio:</strong> {faculty.bio}</p>
            </div>

            {/* PUBLICATIONS */}
            <div style={glassBox}>
              <h2>Publications</h2>

              {publications.length === 0 && (
                <p>No publications available.</p>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(300px, 1fr))",
                  gap: "25px",
                  marginTop: "20px"
                }}
              >
                {publications.map((pub) => {
                  const pubId = pub.pub_id || pub.id;
                  const category = pub.category || pub.publication_type;
                  const paperUrl = pub.url || pub.link;

                  return (
                    <div key={pubId} style={innerCard}>
                      <h4>{pub.title}</h4>
                      <p><strong>Category:</strong> {category}</p>
                      <p><strong>Year:</strong> {pub.year}</p>

                      {paperUrl && paperUrl.trim() !== '' && !paperUrl.includes('example.com') && (
                        <a
                          href={paperUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={linkBtn}
                        >
                          Open Paper
                        </a>
                      )}

                      {qrCodes[pubId] && (
                        <>
                          <p style={{ marginTop: "15px" }}>
                            <strong>QR Code</strong>
                          </p>
                          <img
                            src={`http://127.0.0.1:5000/api/qr/${qrCodes[pubId]}`}
                            alt="QR"
                            width="140"
                          />
                        </>
                      )}
                    </div>
                  );
                })} 
              </div>
            </div>

            {/* ACTIVITIES */}
            <div style={glassBox}>
              <h2>Activities</h2>

              {activities.length === 0 && (
                <p>No activities available.</p>
              )}

              <ul>
                {activities.map((act) => {
                  const actId = act.activity_id || act.id;
                  return (
                    <li key={actId}>
                      {act.title} ({act.year}) – {act.activity_type} – {act.organizer}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* PORTFOLIO */}
            <div style={glassBox}>
              <h2>Portfolio</h2>
              <a
                href={`http://127.0.0.1:5000/api/faculty/${id}/portfolio`}
                target="_blank"
                rel="noreferrer"
                style={downloadBtn}
              >
                Download Portfolio (PDF)
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const glassBox = {
  background: "rgba(255,255,255,0.22)",
  backdropFilter: "blur(10px)",
  borderRadius: "18px",
  padding: "30px",
  marginBottom: "35px",
  border: "1px solid rgba(255,255,255,0.35)"
};

const innerCard = {
  background: "rgba(255,255,255,0.25)",
  padding: "20px",
  borderRadius: "14px",
  border: "1px solid rgba(255,255,255,0.35)"
};

const linkBtn = {
  display: "inline-block",
  marginTop: "10px",
  padding: "6px 14px",
  background: "rgba(255,255,255,0.35)",
  borderRadius: "18px",
  textDecoration: "none",
  color: "#fff",
  fontSize: "14px"
};

const downloadBtn = {
  display: "inline-block",
  marginTop: "15px",
  padding: "12px 22px",
  background: "rgba(255,255,255,0.35)",
  borderRadius: "25px",
  textDecoration: "none",
  color: "#fff",
  fontWeight: 600
};

export default FacultyProfile;
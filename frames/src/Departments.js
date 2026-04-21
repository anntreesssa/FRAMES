import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Departments() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:5000/api/departments")
      .then((res) => res.json())
      .then((data) => {
        setDepartments(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching departments:", err);
        setLoading(false);
      });
  }, []);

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
          background: "rgba(0,0,0,0.6)"
        }}
      />

      <div
        onClick={() => navigate("/")}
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
      >
        ← BACK
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          padding: "100px 20px 60px",
          maxWidth: "1300px",
          margin: "0 auto"
        }}
      >
        <h1 style={{
          textAlign: "center",
          marginBottom: "80px",
          fontSize: "42px",
          fontWeight: 700,
          letterSpacing: "4px",
          textShadow: "0 2px 15px rgba(0,0,0,0.5)"
        }}>
          DEPARTMENTS
        </h1>

        {loading ? (
          <div style={{ textAlign: "center", fontSize: "20px" }}>Loading Departments...</div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "30px",
              padding: "20px",
              justifyContent: "center",
              justifyItems: "center"
            }}
          >
            {departments.map((dept) => (
              <div
                key={dept.dept_id}
                onClick={() => navigate(`/departments/${dept.dept_id}`)}
                style={{
                  width: "100%",
                  maxWidth: "300px",
                  height: "150px",
                  background: "rgba(255,255,255,0.12)",
                  borderRadius: "28px",
                  cursor: "pointer",
                  backdropFilter: "blur(15px)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "25px",
                  fontSize: "1.1rem",
                  fontWeight: 600,
                  color: "white",
                  boxShadow: "0 15px 35px rgba(0,0,0,0.2)",
                  transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-12px) scale(1.03)";
                  e.currentTarget.style.background = "rgba(255,255,255,0.22)";
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.45)";
                  e.currentTarget.style.boxShadow = "0 20px 45px rgba(0,0,0,0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0) scale(1)";
                  e.currentTarget.style.background = "rgba(255,255,255,0.12)";
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)";
                  e.currentTarget.style.boxShadow = "0 15px 35px rgba(0,0,0,0.2)";
                }}
              >
                {dept.dept_name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Departments;
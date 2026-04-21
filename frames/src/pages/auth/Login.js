import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotUsername, setForgotUsername] = useState("");
  const [forgotStatus, setForgotStatus] = useState({ type: "", message: "" });
  
  const [showInactiveModal, setShowInactiveModal] = useState(false);
  const [showOnLeaveModal, setShowOnLeaveModal] = useState(false);
  const [pendingLoginData, setPendingLoginData] = useState(null);

  const confirmPendingLogin = () => {
    if (pendingLoginData) {
      localStorage.setItem("user", JSON.stringify(pendingLoginData));
      localStorage.setItem("login_id", pendingLoginData.login_id);
      localStorage.setItem("login_type", pendingLoginData.login_type);
      navigate("/faculty");
    }
    setShowOnLeaveModal(false);
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotStatus({ type: "loading", message: "Sending..." });
    try {
      const response = await fetch("http://localhost:5000/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: forgotUsername }),
      });
      const data = await response.json();
      setForgotStatus({ type: "success", message: data.message });
    } catch (error) {
      setForgotStatus({ type: "error", message: "Failed to connect to server." });
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!username.trim() || !password.trim()) {
      setErrorMessage("Please fill all mandatory fields (marked with *)");
      return;
    }

    setIsLoading(true);

    try {
      // Call backend API
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Login successful
        if (data.login_type.toLowerCase() === "faculty" && data.faculty_info) {
          const status = data.faculty_info.status;
          if (status === "Inactive") {
            setShowInactiveModal(true);
            setIsLoading(false);
            return;
          } else if (status === "On Leave") {
            setPendingLoginData(data);
            setShowOnLeaveModal(true);
            setIsLoading(false);
            return;
          }
        }

        // Store user info in localStorage for normal flow
        localStorage.setItem("user", JSON.stringify(data));
        localStorage.setItem("login_id", data.login_id);
        localStorage.setItem("login_type", data.login_type);

        // Navigate based on login type
        if (data.login_type.toLowerCase() === "admin") {
          navigate("/admin");
        } else if (data.login_type.toLowerCase() === "faculty") {
          navigate("/faculty");
        } else {
          navigate("/");
        }
      } else {
        // Login failed
        setErrorMessage(data.message || "Invalid username or password");
      }
    } catch (error) {
      console.error("Login error:", error);
      setErrorMessage("Connection error. Please check if the backend is running.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        backgroundImage: "url('/college.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        position: "relative",
        display: "flex",
        justifyContent: "center",
        alignItems: "center"
      }}
    >
      {/* BACK BUTTON */}
      <div
        onClick={() => navigate("/", { state: { scrollTo: "section2" } })}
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
          color: "#ffffff",
          zIndex: 5
        }}
      >
        ← Back
      </div>

      {/* overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.55)"
        }}
      />

      {/* LOGIN CARD */}
      <div
        className="fade-in"
        style={{
          position: "relative",
          zIndex: 1,
          width: "340px",
          padding: "45px 40px",
          background: "rgba(255,255,255,0.25)",
          borderRadius: "32px",
          backdropFilter: "blur(20px)",
          color: "#ffffff",
          textAlign: "center",
          border: "1px solid rgba(255,255,255,0.4)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)"
        }}
      >
        <h2 style={{ marginBottom: "30px", fontWeight: 700, fontSize: "28px" }}>Login</h2>

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.8)",
              color: "#fff",
              padding: "12px",
              borderRadius: "12px",
              marginBottom: "20px",
              fontSize: "13px",
              textAlign: "center",
              border: "1px solid rgba(255,255,255,0.2)"
            }}
          >
            {errorMessage}
          </div>
        )}

        {/* USERNAME */}
        <input
          placeholder="Username *"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={isLoading}
          style={inputStyle}
        />

        {/* PASSWORD WITH EYE */}
        <div style={{ position: "relative" }}>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password *"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            style={{ ...inputStyle, paddingRight: "55px", marginBottom: "5px" }}
          />

          <span
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: "absolute",
              right: "18px",
              top: "14px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 700,
              color: "#1e293b",
              textTransform: "uppercase"
            }}
          >
            {showPassword ? "Hide" : "Show"}
          </span>
        </div>

        {/* FORGOT PASSWORD LINK */}
        <div style={{ textAlign: "right", marginBottom: "25px" }}>
          <span
            onClick={() => {
              setShowForgotModal(true);
              setForgotStatus({ type: "", message: "" });
              setForgotUsername("");
            }}
            style={{
              fontSize: "13px",
              color: "rgba(255,255,255,0.9)",
              cursor: "pointer",
              textDecoration: "underline",
              fontWeight: 500
            }}
          >
            Forgot Password?
          </span>
        </div>

        <button
          onClick={handleLogin}
          disabled={isLoading}
          style={{
            padding: "16px",
            width: "100%",
            background: isLoading ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.9)",
            color: isLoading ? "#fff" : "#0f172a",
            border: "none",
            borderRadius: "30px",
            cursor: isLoading ? "not-allowed" : "pointer",
            fontSize: "16px",
            fontWeight: 700,
            transition: "all 0.3s ease",
            boxShadow: "0 4px 15px rgba(0,0,0,0.2)"
          }}
        >
          {isLoading ? "Logging in..." : "Login"}
        </button>
      </div>

      {/* FORGOT PASSWORD MODAL */}
      {showForgotModal && (
        <div style={modalOverlayStyle} onClick={() => setShowForgotModal(false)}>
          <div style={modalContentStyle} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "20px", fontWeight: 700 }}>Forgot Password</h3>
            <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", marginBottom: "20px" }}>
              Enter your username to reset your password.
            </p>

            {forgotStatus.message && (
              <div style={{
                padding: "12px",
                borderRadius: "10px",
                fontSize: "13px",
                marginBottom: "15px",
                backgroundColor: forgotStatus.type === "success" ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)",
                border: "1px solid " + (forgotStatus.type === "success" ? "rgba(34, 197, 94, 0.4)" : "rgba(239, 68, 68, 0.4)")
              }}>
                {forgotStatus.message}
              </div>
            )}

            <input
              placeholder="Username"
              value={forgotUsername}
              onChange={(e) => setForgotUsername(e.target.value)}
              style={{ ...inputStyle, background: "rgba(255,255,255,0.9)", color: "#000", marginBottom: "20px" }}
            />

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setShowForgotModal(false)}
                style={{ ...modalBtn, background: "rgba(255,255,255,0.1)", color: "#fff" }}
              >
                Cancel
              </button>
              <button
                onClick={handleForgotSubmit}
                disabled={forgotStatus.type === "loading"}
                style={{ ...modalBtn, background: "#facc15", color: "#0b1c2d" }}
              >
                {forgotStatus.type === "loading" ? "Processing..." : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INACTIVE FACULTY MODAL */}
      {showInactiveModal && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, textAlign: 'center'}} onClick={e => e.stopPropagation()}>
            <div style={{ 
              width: "60px", height: "60px", borderRadius: "50%", 
              backgroundColor: "rgba(239, 68, 68, 0.1)", 
              display: "flex", justifyContent: "center", alignItems: "center", 
              margin: "0 auto 20px auto"
            }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
            </div>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "22px", fontWeight: 700, color: "#fff" }}>Access Denied</h3>
            <p style={{ fontSize: "15px", color: "rgba(255,255,255,0.8)", marginBottom: "25px", lineHeight: "1.5" }}>
              Your account is marked as <strong>Inactive</strong>. You are currently not part of the college and cannot login to the system.
            </p>
            <button
              onClick={() => setShowInactiveModal(false)}
              style={{ ...modalBtn, background: "rgba(255,255,255,0.1)", color: "#fff", width: "100%" }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ON LEAVE FACULTY MODAL */}
      {showOnLeaveModal && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, textAlign: 'center'}} onClick={e => e.stopPropagation()}>
            <div style={{ 
              width: "60px", height: "60px", borderRadius: "50%", 
              backgroundColor: "rgba(59, 130, 246, 0.1)", 
              display: "flex", justifyContent: "center", alignItems: "center", 
              margin: "0 auto 20px auto"
            }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <h3 style={{ margin: "0 0 15px 0", fontSize: "22px", fontWeight: 700, color: "#fff" }}>On Leave Status</h3>
            <p style={{ fontSize: "15px", color: "rgba(255,255,255,0.8)", marginBottom: "25px", lineHeight: "1.5" }}>
              Your account status is currently marked as <strong>On Leave</strong>. Do you wish to continue to your dashboard anyway?
            </p>
            <div style={{ display: "flex", gap: "15px" }}>
              <button
                onClick={() => { setShowOnLeaveModal(false); setPendingLoginData(null); }}
                style={{ ...modalBtn, background: "rgba(255,255,255,0.1)", color: "#fff" }}
              >
                Cancel
              </button>
              <button
                onClick={confirmPendingLogin}
                style={{ ...modalBtn, background: "#3b82f6", color: "#fff" }}
              >
                Continue Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const modalOverlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(0,0,0,0.7)",
  backdropFilter: "blur(5px)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 100,
  padding: "20px"
};

const modalContentStyle = {
  background: "rgba(15, 23, 42, 0.95)",
  width: "100%",
  maxWidth: "400px",
  padding: "30px",
  borderRadius: "24px",
  border: "1px solid rgba(255,255,255,0.1)",
  boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
  color: "#fff"
};

const modalBtn = {
  flex: 1,
  padding: "12px",
  border: "none",
  borderRadius: "15px",
  fontSize: "15px",
  fontWeight: 700,
  cursor: "pointer"
};

const inputStyle = {
  width: "100%",
  padding: "13px 16px",
  marginBottom: "18px",
  borderRadius: "25px",
  border: "none",
  outline: "none",
  fontSize: "14px"
};

export default Login;

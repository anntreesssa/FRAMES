import React, { useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";



function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const infoSectionRef = useRef(null);
  useEffect(() => {
    if (location.state?.scrollTo === "section2") {
      infoSectionRef.current.scrollIntoView({ behavior: "auto" });
    }
  }, [location]);
  const topSectionRef = useRef(null);

  const scrollToInfo = () => {
    infoSectionRef.current.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToTop = () => {
    topSectionRef.current.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div style={{ width: "100%", overflowX: "hidden" }}>

      {/* ================= FIRST SECTION ================= */}
      <div
        ref={topSectionRef}
        style={{
          height: "100vh",
          backgroundImage: "url('/college.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          textAlign: "center"
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.4)"
          }}
        />

        <div style={{ zIndex: 1 }}>
          <h1 style={{ fontSize: "52px", fontWeight: 700 }}>
            RAJAGIRI COLLEGE OF MANAGEMENT AND APPLIED SCIENCES
          </h1>

          <h2 style={{ marginTop: "12px", fontSize: "26px", fontWeight: 500 }}>
            Faculty Research & Academic Merit Exhibit System (FRAMES)
          </h2>

          <button
            onClick={scrollToInfo}
            style={{
              marginTop: "40px",
              padding: "14px 42px",
              fontSize: "16px",
              background: "rgba(255,255,255,0.25)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.6)",
              borderRadius: "30px",
              cursor: "pointer",
              backdropFilter: "blur(6px)"
            }}
          >
            View More →
          </button>
        </div>
      </div>

      {/* ================= SECOND SECTION ================= */}
      <div
        ref={infoSectionRef}
        style={{
          minHeight: "100vh",
          backgroundImage: "url('/college.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center"
        }}
      >
        <div
          onClick={() => navigate("/login", { state: { from: "section2" } })}
          style={{
            position: "absolute",
            top: "25px",
            right: "30px",
            padding: "14px 34px",
            background: "rgba(255,255,255,0.25)",
            color: "#ffffff",
            border: "1px solid rgba(255,255,255,0.6)",
            borderRadius: "25px",
            cursor: "pointer",
            backdropFilter: "blur(6px)",
            zIndex: 10,
            fontSize: "16px",
            fontWeight: 500
          }}
        >
          LOGIN
        </div>

        {/* overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.55)"
          }}
        />

        {/* scroll up */}
        <div
          onClick={scrollToTop}
          style={{
            position: "absolute",
            top: "25px",
            left: "30px",
            cursor: "pointer",
            padding: "10px 18px",
            background: "rgba(255,255,255,0.25)",
            border: "1px solid rgba(255,255,255,0.6)",
            borderRadius: "20px",
            backdropFilter: "blur(6px)",
            zIndex: 2,
            fontSize: "15px"
          }}
        >
          ←  Back
        </div>


        <div style={{ zIndex: 1 }}>
          <h2 style={{ fontSize: "32px", marginBottom: "35px" }}>
            ADMINISTRATORS
          </h2>

          {/* ADMIN IMAGES */}
          <div
            style={{
              display: "flex",
              gap: "60px",
              marginBottom: "40px",
              flexWrap: "wrap",
              justifyContent: "center"
            }}
          >
            <div>
              <img
                src="/director.jpg"
                alt="Director"
                style={{ maxWidth: "210px", height: "auto", marginBottom: "12px" }}
              />
              <h3>Director</h3>
              <p>Rev. Fr. Ajeesh Puthussery CMI</p>
            </div>

            <div>
              <img
                src="/principal.jpg"
                alt="Principal"
                style={{ maxWidth: "210px", height: "auto", marginBottom: "12px" }}
              />
              <h3>Principal</h3>
              <p>Dr. Laly Mathew</p>
            </div>
          </div>

          {/* DEPTS BUTTON */}
          <button
            onClick={() => navigate("/departments")}
            style={{
              padding: "14px 42px",
              fontSize: "16px",
              background: "rgba(255,255,255,0.25)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.6)",
              borderRadius: "30px",
              cursor: "pointer",
              backdropFilter: "blur(6px)"
            }}
          >
            Departments →
          </button>
        </div>
      </div>
    </div>
  );
}

export default Home;

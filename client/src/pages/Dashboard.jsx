import { useEffect, useState } from "react";
import { Briefcase, CheckCircle2, ChevronRight, FileText, Sliders, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { HeroMascot, MiniChibi } from "../components/PilotMascot.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { apiRequest } from "../services/api.js";

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [appsCount, setAppsCount] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    apiRequest("/resumes/me")
      .then((res) => setResume(res.data.resume))
      .catch(() => {});
    apiRequest("/applications")
      .then((res) => setAppsCount(res.data.applications?.length || 0))
      .catch(() => {});

    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const dayNum = now.getDate();
  const monthName = now.toLocaleString("en-US", { month: "long" });
  const weekday = now.toLocaleString("en-US", { weekday: "long" });
  const year = now.getFullYear();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const skillsCount = resume?.extractedProfile?.skills?.length ?? 0;

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero-card">
        <div>
          <div className="hero-kicker">APPLYPILOT · JOB BUDDY</div>
          <h1 className="hero-title">Hi, {user?.name?.split(" ")[0] || "Friend"}!</h1>
          <p className="hero-desc">
            Welcome back! I&apos;m glad you visited. Upload your resume, discover matching jobs,
            and approve applications with zero stress.
          </p>
          <div className="carousel-dots">
            <span className="carousel-dot active" />
            <span className="carousel-dot" />
            <span className="carousel-dot" />
          </div>
        </div>
        <HeroMascot />
      </section>

      {/* Bento Grid */}
      <div className="bento-grid">
        {/* Left Column */}
        <div className="bento-col">
          <div className="card" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h2 className="card-title" style={{ margin: 0, fontSize: "1.3rem" }}>About Your Profile</h2>
              <span className="badge badge-muted">
                {resume ? resume.parsingStatus : "NO RESUME"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <p style={{ margin: 0, flex: 1, fontSize: "0.92rem", color: "#3d5674" }}>
                {resume
                  ? `Resume "${resume.originalName}" is loaded with ${skillsCount} skills ready for job matching.`
                  : "Upload your PDF resume first so we can extract your skills and match you with great roles!"}
              </p>
              <MiniChibi variant="happy" />
            </div>
          </div>

          <div className="bento-mini-row">
            <div className="card-slate" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "2.1rem", fontWeight: 800, lineHeight: 1 }}>{dayNum}</div>
                  <div style={{ fontSize: "1rem", fontWeight: 700, opacity: 0.9 }}>{monthName}</div>
                </div>
                <Sparkles size={28} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
                <span style={{ fontSize: "1.2rem", fontWeight: 800 }}>{skillsCount} Skills</span>
                <div className="three-dots">
                  <span /><span /><span />
                </div>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 0, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontSize: "1.65rem", fontWeight: 800, color: "var(--slate)" }}>
                {timeStr}
              </div>
              <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{weekday}</div>
              <div style={{ fontWeight: 800, fontSize: "1rem", color: "var(--text)" }}>
                {monthName} {year}
              </div>
            </div>
          </div>

          <div className="pill-dock">
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {[1, 2, 3, 4, 5].map((p) => (
                <span
                  key={p}
                  title={`Phase ${p} Active`}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "var(--slate-soft)",
                    color: "var(--slate-dark)",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "2px solid #4ade80",
                  }}
                >
                  P{p}
                </span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, color: "var(--slate)" }}>
              <Link to="/resume" title="Resume"><FileText size={18} /></Link>
              <Link to="/preferences" title="Preferences"><Sliders size={18} /></Link>
              <Link to="/jobs" title="Jobs"><Briefcase size={18} /></Link>
              <Link to="/approval" title="Approval"><CheckCircle2 size={18} /></Link>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="bento-col">
          <div className="bento-tile-grid">
            <div className="tile-card" onClick={() => navigate("/resume")}>
              <MiniChibi variant="cat" />
              <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>Resume Buddy</div>
            </div>

            <div className="tile-card" onClick={() => navigate("/jobs")}>
              <MiniChibi variant="happy" />
              <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>Discover Jobs</div>
            </div>

            <div className="tile-card" onClick={() => navigate("/approval")}>
              <Briefcase size={38} color="#5a799c" />
              <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>Batch Approval</div>
            </div>

            <div className="tile-card slate" onClick={() => navigate("/applications")}>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, lineHeight: 1.2 }}>
                View<br />Apps ({appsCount})
              </div>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "#ffffff",
                  color: "var(--slate)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 4,
                }}
              >
                <ChevronRight size={18} />
              </div>
            </div>
          </div>

          <div className="pill-footer">
            <span>ApplyPilot · All 5 Phases Ready</span>
            <div className="three-dots">
              <span /><span /><span />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

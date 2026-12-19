import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { apiRequest } from "../services/api.js";

const PHASES = [
  { num: 1, title: "Foundation, Auth & Resume Intelligence", status: "Active" },
  { num: 2, title: "Job Discovery & Matching", status: "Active" },
  { num: 3, title: "Batch Review & Approval", status: "Active" },
  { num: 4, title: "Application Automation", status: "Next" },
  { num: 5, title: "Notifications, Queues & Live Updates", status: "Planned" },
];

export function Dashboard() {
  const { user } = useAuth();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest("/resumes/me")
      .then((res) => setResume(res.data.resume))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">ApplyPilot — 5-Phase Simplified Build (Phase 1 Active)</p>
        </div>
        <Link to="/resume" className="btn btn-primary">
          {resume ? "Review Resume Profile" : "Upload Resume PDF"}
        </Link>
      </div>

      <div className="grid-3">
        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 6 }}>
            RESUME STATUS
          </div>
          {loading ? (
            <div>Checking...</div>
          ) : resume ? (
            <>
              <div style={{ fontWeight: 700, fontSize: "1.1rem", marginBottom: 6 }}>
                {resume.originalName}
              </div>
              <span
                className={`badge ${
                  resume.parsingStatus === "COMPLETED" ? "badge-success" : "badge-warning"
                }`}
              >
                {resume.parsingStatus}
              </span>
            </>
          ) : (
            <div style={{ color: "var(--muted)" }}>No resume uploaded yet</div>
          )}
        </div>

        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 6 }}>
            EXTRACTED SKILLS
          </div>
          <div style={{ fontWeight: 700, fontSize: "1.4rem" }}>
            {resume?.extractedProfile?.skills?.length ?? 0}
          </div>
          <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
            {resume?.reviewedAt ? "Reviewed by you" : "Awaiting review"}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 6 }}>
            TARGET ROLES
          </div>
          <div style={{ fontWeight: 700, fontSize: "1.4rem" }}>
            {user?.preferences?.targetRoles?.length ?? 0}
          </div>
          <Link to="/preferences" style={{ fontSize: "0.85rem", color: "var(--primary)" }}>
            Edit preferences &rarr;
          </Link>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">5-Phase Project Roadmap</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {PHASES.map((p) => (
            <div
              key={p.num}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 12px",
                borderRadius: 8,
                background: p.status === "Active" ? "#f0fdfa" : "#f8fafc",
                border: "1px solid var(--border)",
              }}
            >
              <div>
                <strong>Phase {p.num}:</strong> {p.title}
              </div>
              <span className={`badge ${p.status === "Active" ? "badge-success" : "badge-muted"}`}>
                {p.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

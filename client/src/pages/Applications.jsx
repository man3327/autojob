import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";

function statusLabel(status) {
  if (status === "SUBMITTED") return "APPLIED";
  if (status === "FAILED") return "FAILED";
  return "READY TO APPLY";
}

function statusBadgeClass(status) {
  if (status === "SUBMITTED") return "badge-success";
  if (status === "FAILED") return "badge-danger";
  return "badge-warning";
}

export function Applications() {
  const [applications, setApplications] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const appsRes = await apiRequest("/applications");
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function markApplied(id) {
    setBusyId(id);
    setError("");
    setMessage("");
    try {
      const res = await apiRequest(`/applications/${id}/confirm-submit`, {
        method: "POST",
      });
      setMessage("Marked as applied! Good luck!");
      setSelectedDetail(res.data);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function viewTimeline(id) {
    try {
      const res = await apiRequest(`/applications/${id}`);
      setSelectedDetail(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Application Form Links</h1>
          <p className="page-subtitle">
            Open each company&apos;s direct application form below, apply, and mark it as applied.
          </p>
        </div>
        <Link to="/jobs" className="btn btn-secondary">
          Find More Jobs
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <div className="card">Loading your shortlisted application links...</div>
      ) : applications.length === 0 ? (
        <div className="card">
          No application links yet. Go to <Link to="/jobs" style={{ color: "var(--slate)", fontWeight: 800 }}>Jobs</Link> and save matching roles to see their direct application links here!
        </div>
      ) : (
        applications.map((app) => (
          <div key={app.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.08rem" }}>
                  {app.job?.title || "Job"}
                </div>
                <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                  {app.job?.company} · Source: {app.job?.source}
                  {app.result?.confirmationRef && ` · Ref: ${app.result.confirmationRef}`}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span className={`badge ${statusBadgeClass(app.status)}`}>
                  {statusLabel(app.status)}
                </span>

                {app.job?.applicationUrl && (
                  <a
                    href={app.job.applicationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                  >
                    Open Application Form &nearr;
                  </a>
                )}

                {app.status !== "SUBMITTED" && (
                  <button
                    className="btn btn-secondary"
                    disabled={busyId === app.id}
                    onClick={() => markApplied(app.id)}
                  >
                    {busyId === app.id ? "Saving..." : "Mark as Applied"}
                  </button>
                )}

                <button className="btn btn-secondary" onClick={() => viewTimeline(app.id)}>
                  History
                </button>
              </div>
            </div>

            {selectedDetail?.application?.id === app.id && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "2px solid var(--border-soft)" }}>
                <div style={{ fontWeight: 700, fontSize: "0.88rem", marginBottom: 8 }}>
                  Timeline
                </div>
                {selectedDetail.events.map((ev) => (
                  <div key={ev.id} style={{ fontSize: "0.85rem", color: "var(--text)", marginBottom: 4 }}>
                    <strong>{ev.fromStatus || "START"} &rarr; {ev.toStatus}</strong>: {ev.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

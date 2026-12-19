import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";

export function Approval() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadBatches() {
    setLoading(true);
    try {
      const res = await apiRequest("/batches");
      setBatches(res.data.batches || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBatches();
  }, []);

  async function handleAction(batchId, action) {
    setBusyId(batchId);
    setError("");
    setMessage("");
    try {
      const res = await apiRequest(`/batches/${batchId}/${action}`, { method: "POST" });
      setMessage(res.message);
      await loadBatches();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Batch Review &amp; Approval</h1>
          <p className="page-subtitle">
            Approving a batch queues applications for preparation. Final submission still requires your explicit confirmation.
          </p>
        </div>
        <Link to="/jobs" className="btn btn-secondary">
          Select More Jobs
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <div className="card">Loading batches...</div>
      ) : batches.length === 0 ? (
        <div className="card">
          No approval batches yet. Go to <Link to="/jobs" style={{ color: "var(--primary)", fontWeight: 600 }}>Jobs</Link> to select matched roles.
        </div>
      ) : (
        batches.map((batch) => (
          <div key={batch.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>{batch.name}</h2>
                <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                  {batch.jobs?.length || 0} job(s) · Profile: {batch.profileSnapshot?.fullName || "Unnamed"} ({batch.profileSnapshot?.email || "No email"})
                </div>
              </div>
              <span
                className={`badge ${
                  batch.status === "APPROVED"
                    ? "badge-success"
                    : batch.status === "REJECTED"
                      ? "badge-danger"
                      : "badge-warning"
                }`}
              >
                {batch.status}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              {(batch.jobs || []).map((job) => (
                <div key={job.id || job} className="sub-item" style={{ marginBottom: 0, padding: 10 }}>
                  <strong>{job.title}</strong> — {job.company}
                </div>
              ))}
            </div>

            {batch.status === "PENDING_REVIEW" ? (
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  className="btn btn-primary"
                  disabled={busyId === batch.id}
                  onClick={() => handleAction(batch.id, "approve")}
                >
                  Approve for Preparation
                </button>
                <button
                  className="btn btn-danger"
                  disabled={busyId === batch.id}
                  onClick={() => handleAction(batch.id, "reject")}
                >
                  Reject Batch
                </button>
              </div>
            ) : batch.status === "APPROVED" ? (
              <Link to="/applications" style={{ color: "var(--primary)", fontWeight: 600, fontSize: "0.9rem" }}>
                View Queued Applications &rarr;
              </Link>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}

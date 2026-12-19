import { useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

export function Applications() {
  const [applications, setApplications] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/applications")
      .then((res) => setApplications(res.data.applications || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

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
          <h1 className="page-title">Applications</h1>
          <p className="page-subtitle">
            Approved batch items enter here as QUEUED. Phase 4 adds browser preparation &amp; final submission consent.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="card">
          No applications queued yet. Approve a batch in <strong>Approval</strong> first.
        </div>
      ) : (
        applications.map((app) => (
          <div key={app.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                  {app.job?.title || "Job"}
                </div>
                <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                  {app.job?.company} · Source: {app.job?.source}
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span className="badge badge-warning">{app.status}</span>
                <button className="btn btn-secondary" onClick={() => viewTimeline(app.id)}>
                  History
                </button>
              </div>
            </div>

            {selectedDetail?.application?.id === app.id && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <div style={{ fontWeight: 600, fontSize: "0.88rem", marginBottom: 8 }}>
                  Audit Timeline
                </div>
                {selectedDetail.events.map((ev) => (
                  <div key={ev.id} style={{ fontSize: "0.85rem", color: "#334155", marginBottom: 4 }}>
                    <strong>{ev.fromStatus || "START"} &rarr; {ev.toStatus}</strong> ({ev.actor}): {ev.message}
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

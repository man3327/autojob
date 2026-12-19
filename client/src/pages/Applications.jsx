import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest, getToken } from "../services/api.js";

function statusBadgeClass(status) {
  if (status === "SUBMITTED") return "badge-success";
  if (status === "FAILED") return "badge-danger";
  if (["READY_FOR_FINAL_SUBMISSION", "MANUAL_ACTION"].includes(status)) return "badge-warning";
  return "badge-muted";
}

export function Applications() {
  const [applications, setApplications] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [appsRes, notifRes] = await Promise.all([
        apiRequest("/applications"),
        apiRequest("/notifications"),
      ]);
      setApplications(appsRes.data.applications || []);
      setNotifications(notifRes.data.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();

    const token = getToken();
    if (!token) return;

    const socket = io("/", { auth: { token } });
    socket.on("application:progress", () => loadAll());
    socket.on("application:submitted", () => loadAll());

    return () => {
      socket.disconnect();
    };
  }, [loadAll]);

  async function runAction(id, endpoint, body) {
    setBusyId(id);
    setError("");
    setMessage("");
    try {
      const res = await apiRequest(`/applications/${id}/${endpoint}`, {
        method: "POST",
        body: body ? JSON.stringify(body) : undefined,
      });
      setMessage(res.message);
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
          <h1 className="page-title">Applications &amp; Live Status</h1>
          <p className="page-subtitle">
            Prepare approved applications, complete any manual checks, and explicitly confirm final submission.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {notifications.length > 0 && (
        <div className="card">
          <h2 className="card-title">Recent Notifications</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} style={{ fontSize: "0.86rem", color: "#334155" }}>
                <span className="badge badge-muted" style={{ marginRight: 8 }}>{n.channel}</span>
                {n.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="card">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="card">
          No applications queued yet. Approve a batch in <strong>Approval</strong> first.
        </div>
      ) : (
        applications.map((app) => (
          <div key={app.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                  {app.job?.title || "Job"}
                </div>
                <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>
                  {app.job?.company} · Source: {app.job?.source}
                  {app.result?.confirmationRef && ` · Ref: ${app.result.confirmationRef}`}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span className={`badge ${statusBadgeClass(app.status)}`}>{app.status}</span>

                {(app.status === "QUEUED" || app.status === "FAILED") && (
                  <button
                    className="btn btn-primary"
                    disabled={busyId === app.id}
                    onClick={() => runAction(app.id, "prepare")}
                  >
                    Prepare Application
                  </button>
                )}

                {app.status === "MANUAL_ACTION" && (
                  <button
                    className="btn btn-primary"
                    disabled={busyId === app.id}
                    onClick={() => runAction(app.id, "verification", { note: "Verified by user" })}
                  >
                    Mark Manual Step Done
                  </button>
                )}

                {app.status === "READY_FOR_FINAL_SUBMISSION" && (
                  <button
                    className="btn btn-primary"
                    disabled={busyId === app.id}
                    onClick={() => runAction(app.id, "confirm-submit")}
                  >
                    Confirm &amp; Submit
                  </button>
                )}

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

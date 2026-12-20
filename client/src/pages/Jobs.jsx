import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api.js";

export function Jobs() {
  const navigate = useNavigate();
  const [source, setSource] = useState("all");
  const [boardToken, setBoardToken] = useState("");
  const [viewMode, setViewMode] = useState("matches");
  const [matches, setMatches] = useState([]);
  const [allJobs, setAllJobs] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchName, setBatchName] = useState("");
  const [loading, setLoading] = useState(true);
  const [discovering, setDiscovering] = useState(false);
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadData(mode = viewMode) {
    setLoading(true);
    setError("");
    try {
      if (mode === "matches") {
        const res = await apiRequest("/jobs/matches");
        setMatches(res.data.matches || []);
      } else {
        const res = await apiRequest("/jobs");
        setAllJobs(res.data.jobs || []);
      }
    } catch (err) {
      if (err.code === "NO_COMPLETED_RESUME" && mode === "matches") {
        setMatches([]);
        setError("Upload and complete your resume first to see ranked matches. Showing all jobs is still available.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(viewMode);
  }, [viewMode]);

  async function handleDiscover(e) {
    e.preventDefault();
    setDiscovering(true);
    setError("");
    setMessage("");
    try {
      const res = await apiRequest("/discovery/start", {
        method: "POST",
        body: JSON.stringify({ source, boardToken: boardToken.trim() }),
      });
      const errCount = res.data.sourceErrors?.length || 0;
      const errNote = errCount > 0 ? ` (${res.data.sourceErrors[0].message})` : "";
      setMessage(`Synced ${res.data.upserted} jobs from ${source}${errNote}.`);
      await loadData(viewMode);
    } catch (err) {
      setError(err.message);
    } finally {
      setDiscovering(false);
    }
  }

  function toggleSelect(jobId) {
    setSelectedIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  }

  async function handleCreateBatch() {
    if (selectedIds.length === 0) return;
    setCreatingBatch(true);
    setError("");
    try {
      await apiRequest("/batches", {
        method: "POST",
        body: JSON.stringify({
          name: batchName.trim() || undefined,
          jobIds: selectedIds,
        }),
      });
      navigate("/approval");
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingBatch(false);
    }
  }

  const items =
    viewMode === "matches"
      ? matches.map((m) => ({ ...m.job, match: m }))
      : allJobs.map((j) => ({ ...j, match: null }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jobs &amp; Matching</h1>
          <p className="page-subtitle">
            Discover jobs from permitted sources, inspect match scores, and send selections to Batch Approval.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <form className="card" onSubmit={handleDiscover}>
        <h2 className="card-title">Discover Jobs</h2>
        <div className="grid-3" style={{ alignItems: "end" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Source Adapter</label>
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">All Free Portals (Remotive + Arbeitnow + Demo)</option>
              <option value="remotive">Remotive Remote Jobs API</option>
              <option value="arbeitnow">Arbeitnow Tech Jobs API</option>
              <option value="greenhouse">Greenhouse Public Board API</option>
              <option value="lever">Lever Public Postings API</option>
              <option value="demo">Demo Sample Jobs (Offline-safe)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>
              {source === "greenhouse" || source === "lever"
                ? "Board Token / Company Slug"
                : "Board / Company (not needed)"}
            </label>
            <input
              disabled={source !== "greenhouse" && source !== "lever"}
              value={boardToken}
              onChange={(e) => setBoardToken(e.target.value)}
              placeholder={source === "greenhouse" ? "e.g. stripe" : source === "lever" ? "e.g. netflix" : "Auto-fetched"}
            />
          </div>
          <button className="btn btn-primary" disabled={discovering}>
            {discovering ? "Discovering..." : "Run Discovery"}
          </button>
        </div>
      </form>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className={`btn ${viewMode === "matches" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setViewMode("matches")}
          >
            Ranked Matches ({matches.length})
          </button>
          <button
            className={`btn ${viewMode === "all" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setViewMode("all")}
          >
            All Discovered Jobs ({allJobs.length})
          </button>
        </div>

        {selectedIds.length > 0 && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              style={{ width: 200 }}
              placeholder="Optional batch name"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
            />
            <button
              className="btn btn-primary"
              disabled={creatingBatch}
              onClick={handleCreateBatch}
            >
              {creatingBatch
                ? "Creating..."
                : `Create Approval Batch (${selectedIds.length})`}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="card">Loading jobs...</div>
      ) : items.length === 0 ? (
        <div className="card">
          No jobs found yet. Click <strong>Run Discovery</strong> above to fetch jobs.
        </div>
      ) : (
        items.map((item) => {
          const checked = selectedIds.includes(item.id);
          return (
            <div key={item.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start" }}>
                <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(item.id)}
                    style={{ width: "auto", marginTop: 4 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "1.08rem" }}>{item.title}</div>
                    <div style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
                      {item.company} ·{" "}
                      {item.location?.remote
                        ? "Remote"
                        : [item.location?.city, item.location?.country].filter(Boolean).join(", ") || "Location unspecified"}{" "}
                      · <span className="badge badge-muted">{item.source}</span>
                    </div>
                  </div>
                </label>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {item.applicationUrl && (
                    <a
                      href={item.applicationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                    >
                      Apply Form &nearr;
                    </a>
                  )}
                  {item.match && (
                    <span
                      className={`badge ${
                        item.match.score >= 70
                          ? "badge-success"
                          : item.match.score >= 45
                            ? "badge-warning"
                            : "badge-muted"
                      }`}
                      style={{ fontSize: "0.9rem", padding: "5px 12px" }}
                    >
                      {item.match.score}% Match
                    </span>
                  )}
                </div>
              </div>

              {item.match && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)", fontSize: "0.86rem" }}>
                  <div style={{ color: "#334155", marginBottom: 6 }}>
                    <strong>Why it matched:</strong> {item.match.explanation}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", color: "var(--muted)" }}>
                    <span>Skills: {item.match.breakdown.skills}/40</span>
                    <span>· Role: {item.match.breakdown.role}/20</span>
                    <span>· Exp: {item.match.breakdown.experience}/15</span>
                    <span>· Location: {item.match.breakdown.location}/15</span>
                    <span>· Pref: {item.match.breakdown.preference}/10</span>
                  </div>
                  {item.match.missingSkills?.length > 0 && (
                    <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ color: "var(--muted)" }}>Not in resume:</span>
                      {item.match.missingSkills.map((s) => (
                        <span key={s} className="badge badge-warning">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

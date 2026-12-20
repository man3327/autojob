import { useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { apiRequest } from "../services/api.js";

export function Preferences() {
  const { user, setUser } = useAuth();
  const prefs = user?.preferences || {};

  const [targetRoles, setTargetRoles] = useState((prefs.targetRoles || []).join(", "));
  const [locations, setLocations] = useState((prefs.locations || []).join(", "));
  const [remoteOnly, setRemoteOnly] = useState(Boolean(prefs.remoteOnly));
  const [experienceYears, setExperienceYears] = useState(prefs.experienceYears ?? "");
  const [minSalary, setMinSalary] = useState(prefs.minSalary ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await apiRequest("/users/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          targetRoles: targetRoles.split(",").map((s) => s.trim()).filter(Boolean),
          locations: locations.split(",").map((s) => s.trim()).filter(Boolean),
          remoteOnly,
          experienceYears: experienceYears === "" ? null : Number(experienceYears),
          minSalary: minSalary === "" ? null : Number(minSalary),
        }),
      });
      setUser(res.data.user);
      setMessage("Preferences saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Job Preferences</h1>
          <p className="page-subtitle">Used to filter and rank discovered jobs and internships.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <form className="card" onSubmit={handleSave}>
        <div className="form-group">
          <label>Target Roles (comma-separated)</label>
          <input
            value={targetRoles}
            onChange={(e) => setTargetRoles(e.target.value)}
            placeholder="Backend Engineer, Full Stack Developer"
          />
        </div>
        <div className="form-group">
          <label>Preferred Locations (comma-separated)</label>
          <input
            value={locations}
            onChange={(e) => setLocations(e.target.value)}
            placeholder="Bengaluru, Remote"
          />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Years of Experience</label>
            <input
              type="number"
              min="0"
              max="50"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Minimum Salary (optional)</label>
            <input
              type="number"
              min="0"
              value={minSalary}
              onChange={(e) => setMinSalary(e.target.value)}
            />
          </div>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
          <input
            type="checkbox"
            checked={remoteOnly}
            onChange={(e) => setRemoteOnly(e.target.checked)}
            style={{ width: "auto" }}
          />
          Remote jobs only
        </label>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </form>
    </div>
  );
}

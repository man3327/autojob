import { useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

const EMPTY_PROFILE = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  summary: "",
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
};

export function Resume() {
  const [resume, setResume] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [skillsText, setSkillsText] = useState("");
  const [certsText, setCertsText] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function applyResumeData(doc) {
    setResume(doc);
    const p = { ...EMPTY_PROFILE, ...(doc?.extractedProfile || {}) };
    setProfile(p);
    setSkillsText((p.skills || []).join(", "));
    setCertsText((p.certifications || []).join(", "));
  }

  useEffect(() => {
    apiRequest("/resumes/me")
      .then((res) => {
        if (res.data.resume) applyResumeData(res.data.resume);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSuccess("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      const res = await apiRequest("/resumes/upload", {
        method: "POST",
        body: formData,
      });
      applyResumeData(res.data.resume);
      setSuccess("Resume extracted! Review the fields below and click Save Reviewed Profile.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!resume?.id) return;
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const payload = {
        ...profile,
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        certifications: certsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const res = await apiRequest(`/resumes/${resume.id}/profile`, {
        method: "PATCH",
        body: JSON.stringify({ extractedProfile: payload }),
      });
      applyResumeData(res.data.resume);
      setSuccess("Reviewed profile saved to MongoDB.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function updateArrayItem(field, index, key, value) {
    setProfile((prev) => {
      const next = [...(prev[field] || [])];
      next[index] = { ...next[index], [key]: value };
      return { ...prev, [field]: next };
    });
  }

  function addArrayItem(field, template) {
    setProfile((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), template],
    }));
  }

  function removeArrayItem(field, index) {
    setProfile((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((_, i) => i !== index),
    }));
  }

  if (loading) return <div className="card">Loading resume...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Resume Intelligence</h1>
          <p className="page-subtitle">
            Upload a text-based PDF resume, inspect extracted facts, and save corrections.
          </p>
        </div>
        {resume && (
          <span
            className={`badge ${
              resume.parsingStatus === "COMPLETED" ? "badge-success" : "badge-warning"
            }`}
          >
            {resume.parsingStatus} ({resume.extractionSource})
          </span>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      {resume?.warnings?.length > 0 && (
        <div className="alert alert-warning">
          {resume.warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      )}

      <div className="card">
        <h2 className="card-title">1. Upload Resume PDF (max 5 MB)</h2>
        <div className="upload-zone">
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={uploading}
            onChange={handleUpload}
            style={{ maxWidth: 320 }}
          />
          <p style={{ margin: "10px 0 0", fontSize: "0.85rem", color: "var(--muted)" }}>
            {uploading
              ? "Extracting text and structuring profile..."
              : resume
                ? `Current file: ${resume.originalName}`
                : "Stored privately on the server. Scanned image-only PDFs are not supported."}
          </p>
        </div>
      </div>

      {resume && (
        <form onSubmit={handleSave}>
          <div className="card">
            <h2 className="card-title">2. Review &amp; Edit Candidate Profile</h2>
            <div className="grid-2">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Summary</label>
              <textarea
                rows={3}
                value={profile.summary}
                onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Skills (comma-separated)</label>
                <input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, Node.js, MongoDB"
                />
              </div>
              <div className="form-group">
                <label>Certifications (comma-separated)</label>
                <input
                  value={certsText}
                  onChange={(e) => setCertsText(e.target.value)}
                  placeholder="AWS Cloud Practitioner"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 className="card-title" style={{ margin: 0 }}>Experience</h2>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  addArrayItem("experience", {
                    company: "",
                    role: "",
                    startDate: "",
                    endDate: "",
                    description: "",
                  })
                }
              >
                + Add Experience
              </button>
            </div>
            {(profile.experience || []).map((exp, idx) => (
              <div key={idx} className="sub-item">
                <div className="grid-2">
                  <div className="form-group">
                    <label>Role</label>
                    <input
                      value={exp.role || ""}
                      onChange={(e) => updateArrayItem("experience", idx, "role", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Company</label>
                    <input
                      value={exp.company || ""}
                      onChange={(e) => updateArrayItem("experience", idx, "company", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Start Date</label>
                    <input
                      value={exp.startDate || ""}
                      onChange={(e) => updateArrayItem("experience", idx, "startDate", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>End Date</label>
                    <input
                      value={exp.endDate || ""}
                      onChange={(e) => updateArrayItem("experience", idx, "endDate", e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    rows={2}
                    value={exp.description || ""}
                    onChange={(e) => updateArrayItem("experience", idx, "description", e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => removeArrayItem("experience", idx)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 className="card-title" style={{ margin: 0 }}>Education</h2>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  addArrayItem("education", {
                    institution: "",
                    degree: "",
                    fieldOfStudy: "",
                    startDate: "",
                    endDate: "",
                    grade: "",
                  })
                }
              >
                + Add Education
              </button>
            </div>
            {(profile.education || []).map((edu, idx) => (
              <div key={idx} className="sub-item">
                <div className="grid-3">
                  <div className="form-group">
                    <label>Institution</label>
                    <input
                      value={edu.institution || ""}
                      onChange={(e) => updateArrayItem("education", idx, "institution", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Degree</label>
                    <input
                      value={edu.degree || ""}
                      onChange={(e) => updateArrayItem("education", idx, "degree", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Field / Grade</label>
                    <input
                      value={edu.fieldOfStudy || edu.grade || ""}
                      onChange={(e) => updateArrayItem("education", idx, "fieldOfStudy", e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => removeArrayItem("education", idx)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Reviewed Profile"}
          </button>
        </form>
      )}
    </div>
  );
}

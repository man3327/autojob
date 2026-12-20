import { extractExperienceRange, extractSkillsFromText, parseLocation, stripHtml } from "./jobUtils.js";

export const remotiveAdapter = {
  sourceName: "remotive",
  async fetchJobs(config = {}) {
    const limit = Math.min(Number(config.limit) || 20, 40);
    const url = `https://remotive.com/api/remote-jobs?limit=${limit}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      throw new Error(`Remotive API returned ${res.status}`);
    }
    const data = await res.json();
    return (data.jobs || []).slice(0, limit);
  },
  normalizeJob(raw) {
    const description = stripHtml(raw.description || "");
    return {
      source: "remotive",
      sourceJobId: String(raw.id),
      title: raw.title || "Untitled Role",
      company: raw.company_name || "Remote Company",
      description: description.slice(0, 4000),
      skills:
        Array.isArray(raw.tags) && raw.tags.length > 0
          ? raw.tags.slice(0, 12)
          : extractSkillsFromText(`${raw.title} ${description}`),
      location: {
        ...parseLocation(raw.candidate_required_location || "Remote"),
        remote: true,
      },
      experience: extractExperienceRange(description),
      employmentType: raw.job_type || "full-time",
      applicationUrl: raw.url || "",
      postedAt: raw.publication_date ? new Date(raw.publication_date) : null,
      status: "ACTIVE",
    };
  },
};

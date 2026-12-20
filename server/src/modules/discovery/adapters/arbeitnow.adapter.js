import { extractExperienceRange, extractSkillsFromText, parseLocation, stripHtml } from "./jobUtils.js";

export const arbeitnowAdapter = {
  sourceName: "arbeitnow",
  async fetchJobs(config = {}) {
    const limit = Math.min(Number(config.limit) || 20, 40);
    const url = "https://www.arbeitnow.com/api/job-board-api";
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      throw new Error(`Arbeitnow API returned ${res.status}`);
    }
    const data = await res.json();
    return (data.data || []).slice(0, limit);
  },
  normalizeJob(raw) {
    const description = stripHtml(raw.description || "");
    const loc = parseLocation(raw.location || "");
    return {
      source: "arbeitnow",
      sourceJobId: String(raw.slug || raw.url),
      title: raw.title || "Untitled Role",
      company: raw.company_name || "Employer",
      description: description.slice(0, 4000),
      skills:
        Array.isArray(raw.tags) && raw.tags.length > 0
          ? raw.tags.slice(0, 12)
          : extractSkillsFromText(`${raw.title} ${description}`),
      location: {
        city: loc.city,
        country: loc.country,
        remote: Boolean(raw.remote) || loc.remote,
      },
      experience: extractExperienceRange(description),
      employmentType: Array.isArray(raw.job_types) && raw.job_types[0] ? raw.job_types[0] : "full-time",
      applicationUrl: raw.url || "",
      postedAt: raw.created_at ? new Date(raw.created_at * 1000) : null,
      status: "ACTIVE",
    };
  },
};

import {
  extractExperienceRange,
  extractSkillsFromText,
  parseLocation,
  stripHtml,
} from "./jobUtils.js";

export const leverAdapter = {
  sourceName: "lever",
  async fetchJobs(config = {}) {
    const companySlug = (config.companySlug || config.boardToken || "netflix").trim();
    const url = `https://api.lever.co/v0/postings/${encodeURIComponent(companySlug)}?mode=json`;

    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      throw new Error(`Lever API returned ${res.status} for "${companySlug}".`);
    }
    const data = await res.json();
    return (Array.isArray(data) ? data : []).slice(0, config.limit || 25).map((job) => ({
      ...job,
      _companySlug: companySlug,
    }));
  },
  normalizeJob(raw) {
    const description = stripHtml(raw.descriptionPlain || raw.description || "");
    return {
      source: "lever",
      sourceJobId: String(raw.id),
      title: raw.text || "Untitled Role",
      company: raw._companySlug || "Lever Employer",
      description: description.slice(0, 4000),
      skills: extractSkillsFromText(`${raw.text} ${description}`),
      location: parseLocation(raw.categories?.location || ""),
      experience: extractExperienceRange(description),
      employmentType: raw.categories?.commitment || "full-time",
      applicationUrl: raw.hostedUrl || raw.applyUrl || "",
      postedAt: raw.createdAt ? new Date(raw.createdAt) : null,
      status: "ACTIVE",
    };
  },
};

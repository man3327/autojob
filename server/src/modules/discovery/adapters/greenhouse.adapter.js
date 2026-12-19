import {
  extractExperienceRange,
  extractSkillsFromText,
  parseLocation,
  stripHtml,
} from "./jobUtils.js";

export const greenhouseAdapter = {
  sourceName: "greenhouse",
  async fetchJobs(config = {}) {
    const boardToken = (config.boardToken || "stripe").trim();
    const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
      boardToken
    )}/jobs?content=true`;

    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      throw new Error(`Greenhouse API returned ${res.status} for board "${boardToken}".`);
    }
    const data = await res.json();
    return (data.jobs || []).slice(0, config.limit || 25).map((job) => ({
      ...job,
      _boardToken: boardToken,
    }));
  },
  normalizeJob(raw) {
    const description = stripHtml(raw.content || "");
    return {
      source: "greenhouse",
      sourceJobId: String(raw.id),
      title: raw.title || "Untitled Role",
      company: raw.company_name || raw._boardToken || "Greenhouse Employer",
      description: description.slice(0, 4000),
      skills: extractSkillsFromText(`${raw.title} ${description}`),
      location: parseLocation(raw.location?.name || ""),
      experience: extractExperienceRange(description),
      employmentType: "full-time",
      applicationUrl: raw.absolute_url || "",
      postedAt: raw.updated_at ? new Date(raw.updated_at) : null,
      status: "ACTIVE",
    };
  },
};

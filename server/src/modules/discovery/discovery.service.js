import { AppError } from "../../middleware/errors.js";
import { Job } from "../../models/Job.js";
import { demoAdapter } from "./adapters/demo.adapter.js";
import { greenhouseAdapter } from "./adapters/greenhouse.adapter.js";
import { leverAdapter } from "./adapters/lever.adapter.js";

const ADAPTERS = {
  demo: demoAdapter,
  greenhouse: greenhouseAdapter,
  lever: leverAdapter,
};

export async function runDiscovery({ source = "demo", boardToken = "", limit = 25 } = {}) {
  const selectedKeys =
    source === "all" ? Object.keys(ADAPTERS) : [source].filter((k) => ADAPTERS[k]);

  if (selectedKeys.length === 0) {
    throw new AppError(
      `Unsupported discovery source "${source}". Use demo, greenhouse, lever, or all.`,
      400,
      "INVALID_SOURCE"
    );
  }

  let fetched = 0;
  let upserted = 0;
  const sourceErrors = [];

  for (const key of selectedKeys) {
    const adapter = ADAPTERS[key];
    try {
      const rawJobs = await adapter.fetchJobs({ boardToken, companySlug: boardToken, limit });
      const normalized = rawJobs
        .map((raw) => adapter.normalizeJob(raw))
        .filter((j) => j.source && j.sourceJobId && j.title && j.applicationUrl);

      fetched += normalized.length;
      const now = new Date();

      for (const job of normalized) {
        await Job.updateOne(
          { source: job.source, sourceJobId: job.sourceJobId },
          {
            $set: {
              title: job.title,
              company: job.company,
              description: job.description,
              skills: job.skills,
              location: job.location,
              experience: job.experience,
              employmentType: job.employmentType,
              applicationUrl: job.applicationUrl,
              postedAt: job.postedAt,
              status: job.status,
              lastSeenAt: now,
            },
            $setOnInsert: {
              firstSeenAt: now,
            },
          },
          { upsert: true }
        );
        upserted += 1;
      }
    } catch (err) {
      sourceErrors.push({ source: key, message: err.message });
    }
  }

  return {
    sourcesRun: selectedKeys,
    fetched,
    upserted,
    sourceErrors,
  };
}

export async function searchJobs({ q = "", source = "", remote = "", limit = 50 } = {}) {
  const filter = { status: "ACTIVE" };
  if (source) filter.source = source;
  if (remote === "true") filter["location.remote"] = true;
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: regex }, { company: regex }, { skills: regex }];
  }

  const jobs = await Job.find(filter)
    .sort({ lastSeenAt: -1, createdAt: -1 })
    .limit(Math.min(Number(limit) || 50, 100));

  return jobs.map((j) => ({
    id: j._id.toString(),
    source: j.source,
    sourceJobId: j.sourceJobId,
    title: j.title,
    company: j.company,
    description: j.description,
    skills: j.skills,
    location: j.location,
    experience: j.experience,
    employmentType: j.employmentType,
    applicationUrl: j.applicationUrl,
    postedAt: j.postedAt,
    firstSeenAt: j.firstSeenAt,
    lastSeenAt: j.lastSeenAt,
    status: j.status,
  }));
}

import { AppError } from "../../middleware/errors.js";
import { Application } from "../../models/Application.js";
import { Job } from "../../models/Job.js";
import { JobMatch } from "../../models/JobMatch.js";
import { Resume } from "../../models/Resume.js";

const SCORING_VERSION = "v1";

function normalizeList(arr = []) {
  return arr.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean);
}

export function computeMatchScore(profile = {}, preferences = {}, job = {}) {
  const candidateSkills = new Set(normalizeList(profile.skills));
  const jobSkills = job.skills || [];

  // 1. Skills overlap (40%)
  let matchedSkills = [];
  let missingSkills = [];
  let skillsPct = 0.5;
  if (jobSkills.length > 0) {
    for (const skill of jobSkills) {
      if (candidateSkills.has(skill.toLowerCase())) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }
    skillsPct = matchedSkills.length / jobSkills.length;
  }

  // 2. Role relevance (20%)
  const targetRoles = normalizeList(preferences.targetRoles);
  const titleLower = (job.title || "").toLowerCase();
  let rolePct = 0.5;
  if (targetRoles.length > 0) {
    const matchedRole = targetRoles.some((role) =>
      role.split(/\s+/).some((word) => word.length > 2 && titleLower.includes(word))
    );
    rolePct = matchedRole ? 1 : 0.2;
  }

  // 3. Experience fit (15%) — unknown stays 0.5, never invented
  let expPct = 0.5;
  const userExp = preferences.experienceYears;
  const minExp = job.experience?.min;
  const maxExp = job.experience?.max;
  if (userExp != null && minExp != null) {
    if (userExp >= minExp && (maxExp == null || userExp <= maxExp + 1)) {
      expPct = 1;
    } else if (userExp + 1 >= minExp) {
      expPct = 0.6;
    } else {
      expPct = 0.2;
    }
  }

  // 4. Location / remote (15%)
  const prefLocs = normalizeList(preferences.locations);
  let locPct = 0.6;
  if (preferences.remoteOnly) {
    locPct = job.location?.remote ? 1 : 0;
  } else if (prefLocs.length > 0) {
    const jobCity = (job.location?.city || "").toLowerCase();
    const jobCountry = (job.location?.country || "").toLowerCase();
    const locMatch =
      (job.location?.remote && prefLocs.includes("remote")) ||
      prefLocs.some((loc) => jobCity.includes(loc) || jobCountry.includes(loc));
    locPct = locMatch ? 1 : 0.3;
  }

  // 5. Preference compatibility (10%)
  const prefPct = job.employmentType === "full-time" ? 1 : 0.7;

  const breakdown = {
    skills: Math.round(skillsPct * 40 * 10) / 10,
    role: Math.round(rolePct * 20 * 10) / 10,
    experience: Math.round(expPct * 15 * 10) / 10,
    location: Math.round(locPct * 15 * 10) / 10,
    preference: Math.round(prefPct * 10 * 10) / 10,
  };

  const score = Math.round(
    (breakdown.skills +
      breakdown.role +
      breakdown.experience +
      breakdown.location +
      breakdown.preference) *
      10
  ) / 10;

  const explanationParts = [];
  if (jobSkills.length > 0) {
    explanationParts.push(`Matched ${matchedSkills.length}/${jobSkills.length} listed skills`);
  } else {
    explanationParts.push("No explicit skills listed on job");
  }
  if (missingSkills.length > 0) {
    explanationParts.push(`not found in resume: ${missingSkills.slice(0, 5).join(", ")}`);
  }
  if (job.location?.remote) {
    explanationParts.push("remote-friendly");
  }

  return {
    score,
    scoringVersion: SCORING_VERSION,
    breakdown,
    missingSkills,
    explanation: explanationParts.join(" · "),
  };
}

export async function getMatchesForUser(user) {
  const resume = await Resume.findOne({ userId: user._id, parsingStatus: "COMPLETED" }).sort({
    createdAt: -1,
  });

  if (!resume) {
    throw new AppError(
      "Upload and complete a resume first before running job matching.",
      400,
      "NO_COMPLETED_RESUME"
    );
  }

  const preferences = user.preferences || {};
  const blocked = new Set(normalizeList(preferences.blockedCompanies));

  const existingApps = await Application.find({
    userId: user._id,
    status: { $ne: "CANCELLED" },
  }).select("jobId");
  const appliedJobIds = new Set(existingApps.map((a) => a.jobId.toString()));

  const jobs = await Job.find({ status: "ACTIVE" }).sort({ lastSeenAt: -1 }).limit(100);

  const results = [];
  for (const job of jobs) {
    // Stage 1: Hard filters
    if (appliedJobIds.has(job._id.toString())) continue;
    if (blocked.has((job.company || "").toLowerCase())) continue;
    if (preferences.remoteOnly && !job.location?.remote) continue;

    // Stage 2: Deterministic weighted scoring
    const computed = computeMatchScore(resume.extractedProfile, preferences, job);

    const saved = await JobMatch.findOneAndUpdate(
      { userId: user._id, jobId: job._id, resumeId: resume._id },
      { $set: computed },
      { upsert: true, new: true }
    );

    results.push({
      id: saved._id.toString(),
      jobId: job._id.toString(),
      resumeId: resume._id.toString(),
      score: saved.score,
      scoringVersion: saved.scoringVersion,
      breakdown: saved.breakdown,
      missingSkills: saved.missingSkills,
      explanation: saved.explanation,
      job: {
        id: job._id.toString(),
        source: job.source,
        title: job.title,
        company: job.company,
        skills: job.skills,
        location: job.location,
        experience: job.experience,
        employmentType: job.employmentType,
        applicationUrl: job.applicationUrl,
      },
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

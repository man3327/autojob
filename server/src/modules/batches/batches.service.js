import mongoose from "mongoose";
import { z } from "zod";
import { AppError } from "../../middleware/errors.js";
import { Application } from "../../models/Application.js";
import { ApplicationBatch } from "../../models/ApplicationBatch.js";
import { ApplicationEvent } from "../../models/ApplicationEvent.js";
import { Job } from "../../models/Job.js";
import { Resume } from "../../models/Resume.js";
import { enqueueApplicationPreparation } from "../../queues/queueManager.js";

const createBatchSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  jobIds: z.array(z.string().trim().min(1)).min(1, "Select at least one job."),
});

function formatBatch(batch) {
  return {
    id: batch._id.toString(),
    name: batch.name,
    status: batch.status,
    resumeId: batch.resumeId?.toString(),
    profileSnapshot: batch.profileSnapshot,
    jobs: (batch.jobIds || []).map((j) =>
      j._id
        ? {
            id: j._id.toString(),
            title: j.title,
            company: j.company,
            source: j.source,
            location: j.location,
            applicationUrl: j.applicationUrl,
          }
        : j.toString()
    ),
    applicationIds: (batch.applicationIds || []).map((a) => a.toString()),
    approvedAt: batch.approvedAt,
    rejectedAt: batch.rejectedAt,
    createdAt: batch.createdAt,
  };
}

export async function createBatch(userId, input) {
  const parsed = createBatchSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message || "Invalid batch request.", 400, "VALIDATION_ERROR");
  }

  const validIds = parsed.data.jobIds.filter((id) => mongoose.isValidObjectId(id));
  if (validIds.length === 0) {
    throw new AppError("Provide valid job IDs.", 400, "INVALID_ID");
  }

  const resume = await Resume.findOne({ userId, parsingStatus: "COMPLETED" }).sort({ createdAt: -1 });
  if (!resume) {
    throw new AppError("Complete your resume profile before creating a batch.", 400, "NO_COMPLETED_RESUME");
  }

  const jobs = await Job.find({ _id: { $in: validIds }, status: "ACTIVE" });
  if (jobs.length === 0) {
    throw new AppError("No active jobs found for the selected IDs.", 404, "NOT_FOUND");
  }

  const p = resume.extractedProfile || {};
  const batch = await ApplicationBatch.create({
    userId,
    resumeId: resume._id,
    name: parsed.data.name || `Batch ${new Date().toLocaleDateString()} (${jobs.length} jobs)`,
    jobIds: jobs.map((j) => j._id),
    profileSnapshot: {
      fullName: p.fullName || "",
      email: p.email || "",
      phone: p.phone || "",
      location: p.location || "",
      skills: p.skills || [],
    },
    status: "PENDING_REVIEW",
  });

  await batch.populate("jobIds");
  return formatBatch(batch);
}

export async function listBatches(userId) {
  const batches = await ApplicationBatch.find({ userId })
    .populate("jobIds")
    .sort({ createdAt: -1 });
  return batches.map(formatBatch);
}

export async function approveBatch(userId, batchId) {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new AppError("Invalid batch ID.", 400, "INVALID_ID");
  }

  const batch = await ApplicationBatch.findOne({ _id: batchId, userId }).populate("jobIds");
  if (!batch) {
    throw new AppError("Batch not found.", 404, "NOT_FOUND");
  }

  if (batch.status === "REJECTED" || batch.status === "CANCELLED") {
    throw new AppError("Cannot approve a rejected batch.", 400, "INVALID_STATE");
  }

  if (batch.status === "APPROVED") {
    return formatBatch(batch);
  }

  const now = new Date();
  const createdAppIds = [];

  for (const job of batch.jobIds) {
    const existingApp = await Application.findOne({ userId, jobId: job._id });
    if (existingApp) {
      createdAppIds.push(existingApp._id);
      continue;
    }

    const app = await Application.create({
      userId,
      jobId: job._id,
      resumeId: batch.resumeId,
      batchId: batch._id,
      status: "QUEUED",
      approval: {
        approvedBy: userId,
        approvedAt: now,
      },
    });

    await ApplicationEvent.create({
      applicationId: app._id,
      actor: "user",
      fromStatus: "PENDING_APPROVAL",
      toStatus: "QUEUED",
      message: `Batch "${batch.name}" approved for preparation.`,
      createdAt: now,
    });

    createdAppIds.push(app._id);
  }

  batch.status = "APPROVED";
  batch.approvedAt = now;
  batch.applicationIds = createdAppIds;
  await batch.save();

  for (const appId of createdAppIds) {
    await enqueueApplicationPreparation(appId, userId);
  }

  return formatBatch(batch);
}

export async function rejectBatch(userId, batchId) {
  if (!mongoose.isValidObjectId(batchId)) {
    throw new AppError("Invalid batch ID.", 400, "INVALID_ID");
  }

  const batch = await ApplicationBatch.findOne({ _id: batchId, userId }).populate("jobIds");
  if (!batch) {
    throw new AppError("Batch not found.", 404, "NOT_FOUND");
  }

  if (batch.status === "APPROVED") {
    throw new AppError("Approved batches cannot be rejected.", 400, "INVALID_STATE");
  }

  if (batch.status !== "REJECTED") {
    batch.status = "REJECTED";
    batch.rejectedAt = new Date();
    await batch.save();
  }

  return formatBatch(batch);
}

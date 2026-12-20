import mongoose from "mongoose";
import { AppError } from "../../middleware/errors.js";
import { Application } from "../../models/Application.js";
import { ApplicationEvent } from "../../models/ApplicationEvent.js";
import { Job } from "../../models/Job.js";
import { Resume } from "../../models/Resume.js";

function formatApplication(app) {
  return {
    id: app._id.toString(),
    status: app.status,
    batchId: app.batchId?.toString(),
    resumeId: app.resumeId?.toString(),
    approval: app.approval,
    submittedAt: app.submittedAt,
    result: app.result,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    job: app.jobId?._id
      ? {
          id: app.jobId._id.toString(),
          title: app.jobId.title,
          company: app.jobId.company,
          source: app.jobId.source,
          location: app.jobId.location,
          applicationUrl: app.jobId.applicationUrl,
        }
      : null,
  };
}

export async function saveJobsToApplications(userId, jobIds = []) {
  const validIds = (Array.isArray(jobIds) ? jobIds : []).filter((id) =>
    mongoose.isValidObjectId(id)
  );
  if (validIds.length === 0) {
    throw new AppError("Select at least one valid job.", 400, "VALIDATION_ERROR");
  }

  const resume = await Resume.findOne({ userId }).sort({ createdAt: -1 });
  if (!resume) {
    throw new AppError("Upload your resume first before saving jobs.", 400, "NO_RESUME");
  }

  const jobs = await Job.find({ _id: { $in: validIds }, status: "ACTIVE" });
  if (jobs.length === 0) {
    throw new AppError("No active jobs found for the selected IDs.", 404, "NOT_FOUND");
  }

  const now = new Date();
  const saved = [];

  for (const job of jobs) {
    let app = await Application.findOne({ userId, jobId: job._id });
    if (!app) {
      app = await Application.create({
        userId,
        jobId: job._id,
        resumeId: resume._id,
        status: "READY_FOR_FINAL_SUBMISSION",
        approval: { approvedBy: userId, approvedAt: now },
        result: { message: "Direct application form link saved." },
      });

      await ApplicationEvent.create({
        applicationId: app._id,
        actor: "user",
        fromStatus: "DISCOVERED",
        toStatus: "READY_FOR_FINAL_SUBMISSION",
        message: "Saved application form link from Jobs.",
        createdAt: now,
      });
    }
    await app.populate("jobId");
    saved.push(formatApplication(app));
  }

  return saved;
}

export async function listUserApplications(userId) {
  const apps = await Application.find({ userId })
    .populate("jobId")
    .sort({ createdAt: -1 });
  return apps.map(formatApplication);
}

export async function getApplicationDetail(userId, applicationId) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError("Invalid application ID.", 400, "INVALID_ID");
  }

  const app = await Application.findOne({ _id: applicationId, userId }).populate("jobId");
  if (!app) {
    throw new AppError("Application not found.", 404, "NOT_FOUND");
  }

  const events = await ApplicationEvent.find({ applicationId: app._id }).sort({ createdAt: 1 });

  return {
    application: formatApplication(app),
    events: events.map((e) => ({
      id: e._id.toString(),
      actor: e.actor,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      message: e.message,
      createdAt: e.createdAt,
    })),
  };
}

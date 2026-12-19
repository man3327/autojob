import mongoose from "mongoose";
import { AppError } from "../../middleware/errors.js";
import { Application } from "../../models/Application.js";
import { ApplicationEvent } from "../../models/ApplicationEvent.js";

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

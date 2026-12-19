import crypto from "node:crypto";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { ApplicationEvent } from "../models/ApplicationEvent.js";
import { AutomationTask } from "../models/AutomationTask.js";
import { Resume } from "../models/Resume.js";
import { notifyUser } from "../modules/notifications/notifications.service.js";
import { emitToUser } from "../sockets/socket.js";
import { fillPermittedForm } from "./adapters/permittedForm.adapter.js";
import { mapProfileToFormFields } from "./formMapper.js";

async function recordTransition(app, fromStatus, toStatus, actor, message) {
  app.status = toStatus;
  await app.save();

  await ApplicationEvent.create({
    applicationId: app._id,
    actor,
    fromStatus,
    toStatus,
    message,
  });

  emitToUser(app.userId, "application:progress", {
    applicationId: app._id.toString(),
    status: toStatus,
    message,
  });
}

export async function prepareApplication(applicationId, userId) {
  const app = await Application.findOne({ _id: applicationId, userId }).populate("jobId");
  if (!app) {
    throw new AppError("Application not found.", 404, "NOT_FOUND");
  }

  // Idempotency guard: never re-prepare already submitted or ready applications
  if (["SUBMITTED", "READY_FOR_FINAL_SUBMISSION"].includes(app.status)) {
    return app;
  }

  const task = await AutomationTask.findOneAndUpdate(
    { applicationId: app._id },
    {
      $setOnInsert: {
        applicationId: app._id,
        userId: app.userId,
        taskType: "PREPARE_APPLICATION",
      },
    },
    { upsert: true, new: true }
  );

  // Simple atomic lock check (avoid concurrent worker runs)
  const lockCutoff = new Date(Date.now() - 60 * 1000);
  const claimed = await AutomationTask.findOneAndUpdate(
    {
      _id: task._id,
      $or: [{ lockedAt: null }, { lockedAt: { $lt: lockCutoff } }],
    },
    { $set: { lockedAt: new Date(), status: "RUNNING" } },
    { new: true }
  );

  if (!claimed) {
    throw new AppError("Application preparation is already in progress.", 409, "TASK_LOCKED");
  }

  try {
    const resume = await Resume.findById(app.resumeId);
    if (!resume) {
      throw new AppError("Associated resume not found.", 404, "NOT_FOUND");
    }

    await recordTransition(
      app,
      app.status,
      "INITIALIZING",
      "worker",
      `Opening permitted application flow for ${app.jobId.title}.`
    );

    const mappedFields = mapProfileToFormFields(resume.extractedProfile);
    await recordTransition(
      app,
      "INITIALIZING",
      "FILLING_FORM",
      "worker",
      "Mapping reviewed profile fields to application form."
    );

    const outcome = await fillPermittedForm({ job: app.jobId, mappedFields });

    claimed.checkpoint = {
      mappedFields,
      filledFields: outcome.filledFields,
      mode: outcome.mode,
      summary: outcome.checkpointSummary,
    };

    if (outcome.requiresManualAction) {
      claimed.status = "PAUSED";
      claimed.currentStep = "MANUAL_ACTION";
      await claimed.save();

      await recordTransition(
        app,
        "FILLING_FORM",
        "MANUAL_ACTION",
        "worker",
        outcome.checkpointSummary
      );
      await notifyUser({
        userId: app.userId,
        applicationId: app._id,
        type: "MANUAL_ACTION_REQUIRED",
        message: `${app.jobId.title} at ${app.jobId.company} needs your manual verification.`,
      });
    } else {
      claimed.status = "COMPLETED";
      claimed.currentStep = "READY_FOR_FINAL_SUBMISSION";
      await claimed.save();

      await recordTransition(
        app,
        "FILLING_FORM",
        "READY_FOR_FINAL_SUBMISSION",
        "worker",
        outcome.checkpointSummary
      );
      await notifyUser({
        userId: app.userId,
        applicationId: app._id,
        type: "READY_FOR_SUBMIT",
        message: `${app.jobId.title} at ${app.jobId.company} is prepared and awaiting your final confirmation.`,
      });
    }

    return app;
  } catch (err) {
    claimed.status = "FAILED";
    claimed.retryCount += 1;
    claimed.lastError = err.message;
    await claimed.save();

    await recordTransition(app, app.status, "FAILED", "worker", err.message);
    throw err;
  } finally {
    await AutomationTask.updateOne({ _id: claimed._id }, { $set: { lockedAt: null } });
  }
}

export async function confirmFinalSubmit(applicationId, userId) {
  const app = await Application.findOne({ _id: applicationId, userId }).populate("jobId");
  if (!app) {
    throw new AppError("Application not found.", 404, "NOT_FOUND");
  }

  // Idempotency: if already submitted, return safely without duplicate submission
  if (app.status === "SUBMITTED") {
    return app;
  }

  if (app.status !== "READY_FOR_FINAL_SUBMISSION") {
    throw new AppError(
      `Application must be READY_FOR_FINAL_SUBMISSION before confirming (current: ${app.status}).`,
      400,
      "INVALID_STATE"
    );
  }

  const now = new Date();
  const ref = `AP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  app.submittedAt = now;
  app.result = {
    confirmationRef: ref,
    message: `Submission confirmed by user for ${app.jobId.title}.`,
  };

  await recordTransition(
    app,
    "READY_FOR_FINAL_SUBMISSION",
    "SUBMITTED",
    "user",
    `Final submission confirmed (Ref: ${ref}).`
  );

  emitToUser(app.userId, "application:submitted", {
    applicationId: app._id.toString(),
    confirmationRef: ref,
  });

  await notifyUser({
    userId: app.userId,
    applicationId: app._id,
    type: "SUBMITTED",
    message: `Application submitted for ${app.jobId.title} at ${app.jobId.company} (Ref: ${ref}).`,
  });

  return app;
}

export async function submitManualVerification(applicationId, userId, { note = "Completed by user" } = {}) {
  const app = await Application.findOne({ _id: applicationId, userId }).populate("jobId");
  if (!app) {
    throw new AppError("Application not found.", 404, "NOT_FOUND");
  }

  if (app.status !== "MANUAL_ACTION") {
    throw new AppError("Application is not waiting for manual action.", 400, "INVALID_STATE");
  }

  await recordTransition(
    app,
    "MANUAL_ACTION",
    "READY_FOR_FINAL_SUBMISSION",
    "user",
    `Manual verification completed: ${note}`
  );

  return app;
}

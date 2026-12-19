import mongoose from "mongoose";

export const APPLICATION_STATUSES = [
  "PENDING_APPROVAL",
  "QUEUED",
  "INITIALIZING",
  "FILLING_FORM",
  "MANUAL_ACTION",
  "READY_FOR_FINAL_SUBMISSION",
  "SUBMITTED",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
  "DUPLICATE",
  "NEEDS_REVIEW",
];

const applicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", required: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "ApplicationBatch", required: true },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "QUEUED",
    },
    approval: {
      approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      approvedAt: { type: Date },
    },
    submittedAt: { type: Date, default: null },
    result: {
      confirmationRef: { type: String, default: "" },
      message: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, jobId: 1 }, { unique: true });

export const Application = mongoose.model("Application", applicationSchema);

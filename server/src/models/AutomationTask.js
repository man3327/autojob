import mongoose from "mongoose";

const automationTaskSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    taskType: {
      type: String,
      enum: ["PREPARE_APPLICATION", "SUBMIT_APPLICATION"],
      default: "PREPARE_APPLICATION",
    },
    status: {
      type: String,
      enum: ["PENDING", "RUNNING", "PAUSED", "COMPLETED", "FAILED"],
      default: "PENDING",
    },
    currentStep: { type: String, default: "QUEUED" },
    retryCount: { type: Number, default: 0 },
    lockedAt: { type: Date, default: null },
    checkpoint: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    lastError: { type: String, default: "" },
  },
  { timestamps: true }
);

export const AutomationTask = mongoose.model("AutomationTask", automationTaskSchema);

import mongoose from "mongoose";

const applicationBatchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", required: true },
    name: { type: String, required: true, trim: true },
    jobIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
    applicationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Application" }],
    profileSnapshot: {
      fullName: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      location: { type: String, default: "" },
      skills: { type: [String], default: [] },
    },
    status: {
      type: String,
      enum: ["PENDING_REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
      default: "PENDING_REVIEW",
    },
    approvedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const ApplicationBatch = mongoose.model("ApplicationBatch", applicationBatchSchema);

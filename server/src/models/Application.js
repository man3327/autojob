import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", required: true },
    status: {
      type: String,
      enum: ["READY_FOR_FINAL_SUBMISSION", "SUBMITTED"],
      default: "READY_FOR_FINAL_SUBMISSION",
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

import mongoose from "mongoose";

const jobMatchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    scoringVersion: { type: String, default: "v1" },
    breakdown: {
      skills: { type: Number, default: 0 },
      role: { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      location: { type: Number, default: 0 },
      preference: { type: Number, default: 0 },
    },
    missingSkills: { type: [String], default: [] },
    explanation: { type: String, default: "" },
  },
  { timestamps: true }
);

jobMatchSchema.index({ userId: 1, jobId: 1, resumeId: 1 }, { unique: true });

export const JobMatch = mongoose.model("JobMatch", jobMatchSchema);

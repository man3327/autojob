import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    source: { type: String, required: true, trim: true },
    sourceJobId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    skills: { type: [String], default: [] },
    location: {
      city: { type: String, default: "" },
      country: { type: String, default: "" },
      remote: { type: Boolean, default: false },
    },
    experience: {
      min: { type: Number, default: null },
      max: { type: Number, default: null },
    },
    employmentType: { type: String, default: "full-time" },
    applicationUrl: { type: String, required: true, trim: true },
    postedAt: { type: Date, default: null },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["ACTIVE", "CLOSED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true }
);

jobSchema.index({ source: 1, sourceJobId: 1 }, { unique: true });

export const Job = mongoose.model("Job", jobSchema);

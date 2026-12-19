import mongoose from "mongoose";

const applicationEventSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      index: true,
    },
    actor: {
      type: String,
      enum: ["user", "system", "worker"],
      default: "system",
    },
    fromStatus: { type: String, default: "" },
    toStatus: { type: String, required: true },
    message: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const ApplicationEvent = mongoose.model("ApplicationEvent", applicationEventSchema);

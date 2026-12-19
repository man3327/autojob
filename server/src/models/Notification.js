import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      default: null,
    },
    channel: {
      type: String,
      enum: ["in_app", "whatsapp"],
      default: "in_app",
    },
    type: {
      type: String,
      enum: ["INFO", "MANUAL_ACTION_REQUIRED", "READY_FOR_SUBMIT", "SUBMITTED", "FAILED"],
      default: "INFO",
    },
    status: {
      type: String,
      enum: ["SENT", "DELIVERED", "FAILED", "SKIPPED"],
      default: "SENT",
    },
    providerMessageId: { type: String, default: "" },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Notification = mongoose.model("Notification", notificationSchema);

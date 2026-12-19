import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema(
  {
    targetRoles: { type: [String], default: [] },
    locations: { type: [String], default: [] },
    remoteOnly: { type: Boolean, default: false },
    minSalary: { type: Number, default: null },
    experienceYears: { type: Number, default: null },
    blockedCompanies: { type: [String], default: [] },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, default: "", trim: true },
    whatsappOptIn: { type: Boolean, default: false },
    preferences: { type: preferencesSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);

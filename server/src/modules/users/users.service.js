import { z } from "zod";
import { AppError } from "../../middleware/errors.js";
import { User } from "../../models/User.js";
import { formatUser } from "../auth/auth.service.js";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsappOptIn: z.boolean().optional(),
});

const preferencesSchema = z.object({
  targetRoles: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  locations: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  remoteOnly: z.boolean().optional(),
  minSalary: z.number().nonnegative().nullable().optional(),
  experienceYears: z.number().min(0).max(50).nullable().optional(),
  blockedCompanies: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
});

export async function updateUserProfile(userId, input) {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message || "Invalid profile update.", 400, "VALIDATION_ERROR");
  }

  const user = await User.findByIdAndUpdate(userId, { $set: parsed.data }, { new: true });
  if (!user) throw new AppError("User not found.", 404, "NOT_FOUND");
  return formatUser(user);
}

export async function updateUserPreferences(userId, input) {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message || "Invalid preferences.", 400, "VALIDATION_ERROR");
  }

  const updates = {};
  for (const [key, val] of Object.entries(parsed.data)) {
    updates[`preferences.${key}`] = val;
  }

  const user = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true });
  if (!user) throw new AppError("User not found.", 404, "NOT_FOUND");
  return formatUser(user);
}

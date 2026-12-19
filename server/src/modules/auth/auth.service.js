import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errors.js";
import { User } from "../../models/User.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
  phone: z.string().trim().max(30).optional().default(""),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function toSafeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    whatsappOptIn: Boolean(user.whatsappOptIn),
    preferences: user.preferences || {},
    createdAt: user.createdAt,
  };
}

export async function registerUser(input) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message || "Invalid input.", 400, "VALIDATION_ERROR");
  }

  const { name, email, password, phone } = parsed.data;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409, "DUPLICATE_EMAIL");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone });
  const token = signToken(user);

  return { token, user: toSafeUser(user) };
}

export async function loginUser(input) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message || "Invalid credentials.", 400, "VALIDATION_ERROR");
  }

  const { email, password } = parsed.data;
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  const token = signToken(user);
  return { token, user: toSafeUser(user) };
}

export function formatUser(user) {
  return toSafeUser(user);
}

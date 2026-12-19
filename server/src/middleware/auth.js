import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "./errors.js";

export async function protect(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError("Invalid or expired token.", 401, "INVALID_TOKEN");
    }

    const user = await User.findById(decoded.sub).select("_id name email phone whatsappOptIn preferences");
    if (!user) {
      throw new AppError("User account no longer exists.", 401, "UNAUTHORIZED");
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

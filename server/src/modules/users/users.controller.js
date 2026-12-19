import { formatUser } from "../auth/auth.service.js";
import * as usersService from "./users.service.js";

export function getProfile(req, res) {
  res.json({
    success: true,
    message: "User profile loaded.",
    data: { user: formatUser(req.user) },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const user = await usersService.updateUserProfile(req.user._id, req.body);
    res.json({
      success: true,
      message: "Profile updated.",
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePreferences(req, res, next) {
  try {
    const user = await usersService.updateUserPreferences(req.user._id, req.body);
    res.json({
      success: true,
      message: "Job preferences updated.",
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

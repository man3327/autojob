import * as authService from "./auth.service.js";

export async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    res.json({
      success: true,
      message: "Signed in successfully.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export function me(req, res) {
  res.json({
    success: true,
    message: "Authenticated user loaded.",
    data: { user: authService.formatUser(req.user) },
  });
}

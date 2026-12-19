export class AppError extends Error {
  constructor(message, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
      code: "DUPLICATE_EMAIL",
    });
  }

  const status = err.statusCode || 500;
  const code = err.code || "SERVER_ERROR";
  const message =
    status >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error."
      : err.message || "Something went wrong.";

  if (status >= 500) {
    console.error("[ServerError]", err);
  }

  res.status(status).json({
    success: false,
    message,
    code,
  });
}

import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import applicationsRoutes from "./modules/applications/applications.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import batchesRoutes from "./modules/batches/batches.routes.js";
import discoveryRoutes from "./modules/discovery/discovery.routes.js";
import matchingRoutes from "./modules/matching/matching.routes.js";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import resumesRoutes from "./modules/resumes/resumes.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import twilioWebhookRoutes from "./webhooks/twilio.webhook.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

// Minimal request logger (never logs tokens or resume contents)
app.use((req, _res, next) => {
  if (env.nodeEnv !== "test") {
    console.log(`${req.method} ${req.originalUrl}`);
  }
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "ApplyPilot API is running.",
    data: { phase: 5, env: env.nodeEnv },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/resumes", resumesRoutes);
app.use("/api/discovery", discoveryRoutes);
app.use("/api/jobs", matchingRoutes);
app.use("/api/batches", batchesRoutes);
app.use("/api/applications", applicationsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/webhooks", twilioWebhookRoutes);

// Serve built React SPA in production (never serve server/uploads!)
const clientDist = path.resolve(__dirname, "../../client/dist");
if (env.nodeEnv === "production" && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("/{*splat}", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;

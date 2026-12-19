import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import authRoutes from "./modules/auth/auth.routes.js";
import applicationsRoutes from "./modules/applications/applications.routes.js";
import batchesRoutes from "./modules/batches/batches.routes.js";
import discoveryRoutes from "./modules/discovery/discovery.routes.js";
import matchingRoutes from "./modules/matching/matching.routes.js";
import resumesRoutes from "./modules/resumes/resumes.routes.js";
import usersRoutes from "./modules/users/users.routes.js";

const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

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
    data: { phase: 1, env: env.nodeEnv },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/resumes", resumesRoutes);
app.use("/api/discovery", discoveryRoutes);
app.use("/api/jobs", matchingRoutes);
app.use("/api/batches", batchesRoutes);
app.use("/api/applications", applicationsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

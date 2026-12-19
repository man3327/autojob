import express from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractTextFromPdf } from "./extractText.js";
import { parseProfile, sanitizeProfile } from "./parseProfile.js";
import { readSavedResume, saveResume } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));

function sendError(res, error) {
  const code = error.code || "SERVER_ERROR";
  const status = code === "SERVER_ERROR" ? 500 : 400;
  res.status(status).json({
    success: false,
    message: status === 500 ? "Something went wrong while reading the resume." : error.message,
    code,
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "AutoJob is running.", data: { phase: 1 } });
});

app.get("/api/resume", async (_req, res, next) => {
  try {
    const saved = await readSavedResume();
    res.json({
      success: true,
      message: saved ? "Saved profile loaded." : "No profile saved yet.",
      data: saved,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/resume/upload", (req, res, next) => {
  upload.single("resume")(req, res, (error) => {
    if (error) {
      error.code = error.code === "LIMIT_FILE_SIZE" ? "FILE_TOO_LARGE" : "INVALID_FILE";
      error.message = error.code === "FILE_TOO_LARGE" ? "PDF must be 5 MB or smaller." : "Upload a single PDF resume.";
      return sendError(res, error);
    }
    next();
  });
}, async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Choose a PDF resume first.");
      error.code = "INVALID_FILE";
      throw error;
    }

    const name = req.file.originalname || "resume.pdf";
    if (!name.toLowerCase().endsWith(".pdf")) {
      const error = new Error("Only PDF resumes are accepted.");
      error.code = "INVALID_FILE";
      throw error;
    }

    const extractedText = await extractTextFromPdf(req.file.buffer);
    const { profile, warnings } = parseProfile(extractedText);
    const saved = await saveResume({
      originalName: name,
      parsingStatus: "NEEDS_REVIEW",
      warnings,
      extractedText,
      profile,
    });

    res.json({
      success: true,
      message: "Resume read. Review the profile, fix anything wrong, then save.",
      data: saved,
    });
  } catch (error) {
    if (!error.code) return next(error);
    sendError(res, error);
  }
});

app.put("/api/resume/profile", async (req, res, next) => {
  try {
    const existing = await readSavedResume();
    if (!existing) {
      const error = new Error("Upload a resume before saving a profile.");
      error.code = "NO_RESUME";
      throw error;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const saved = await saveResume({
      ...existing,
      parsingStatus: "CONFIRMED",
      warnings: [],
      profile,
    });

    res.json({
      success: true,
      message: "Profile saved. Phase 2 will use this profile to find relevant roles.",
      data: saved,
    });
  } catch (error) {
    if (!error.code) return next(error);
    sendError(res, error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  sendError(res, error.code ? error : Object.assign(error, { code: "SERVER_ERROR" }));
});

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, "127.0.0.1", () => {
  console.log(`AutoJob phase 1 running at http://127.0.0.1:${port}`);
});

server.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});

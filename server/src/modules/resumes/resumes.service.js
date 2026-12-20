import crypto from "node:crypto";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errors.js";
import { Resume } from "../../models/Resume.js";
import { extractStructuredProfile, extractedProfileZodSchema } from "../../services/aiExtractor.js";
import { extractTextFromPdf } from "../../services/pdfExtractor.js";

function toSafeResume(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    originalName: doc.originalName,
    fileSize: doc.fileSize,
    parsingStatus: doc.parsingStatus,
    extractionSource: doc.extractionSource,
    errorMessage: doc.errorMessage || "",
    warnings: doc.warnings || [],
    extractedProfile: doc.extractedProfile || {},
    reviewedAt: doc.reviewedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function processUploadedResume(userId, file) {
  if (!file) {
    throw new AppError("A valid PDF is required.", 400, "INVALID_FILE");
  }

  const resume = await Resume.create({
    userId,
    originalName: file.originalname || "resume.pdf",
    storageKey: file.filename || `${crypto.randomUUID()}.pdf`,
    fileSize: file.size,
    parsingStatus: "PROCESSING",
  });

  try {
    const buffer = file.buffer || (await fs.readFile(file.path));
    const text = await extractTextFromPdf(buffer);
    const { profile, warnings, source } = await extractStructuredProfile(text);

    resume.parsingStatus = "COMPLETED";
    resume.extractionSource = source;
    resume.warnings = warnings;
    resume.extractedProfile = profile;
    await resume.save();

    return toSafeResume(resume);
  } catch (err) {
    const isOcrNeeded = err.code === "NO_TEXT";
    resume.parsingStatus = isOcrNeeded ? "UNSUPPORTED_OCR_NEEDED" : "FAILED";
    resume.errorMessage = err.message || "Could not process resume.";
    await resume.save();

    if (err instanceof AppError || err.code) {
      throw new AppError(err.message, 400, err.code || "EXTRACTION_FAILED");
    }
    throw new AppError("Resume extraction failed. Please try again.", 502, "AI_EXTRACTION_FAILED");
  }
}

export async function getLatestResume(userId) {
  const resume = await Resume.findOne({ userId }).sort({ createdAt: -1 });
  return toSafeResume(resume);
}

export async function updateResumeProfile(userId, resumeId, profileInput) {
  if (!mongoose.isValidObjectId(resumeId)) {
    throw new AppError("Invalid resume ID.", 400, "INVALID_ID");
  }

  const parsed = extractedProfileZodSchema.safeParse(profileInput);
  if (!parsed.success) {
    throw new AppError(
      parsed.error.issues[0]?.message || "Invalid profile data.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const resume = await Resume.findOne({ _id: resumeId, userId });
  if (!resume) {
    throw new AppError("Resume not found.", 404, "NOT_FOUND");
  }

  resume.extractedProfile = parsed.data;
  resume.reviewedAt = new Date();
  await resume.save();

  return toSafeResume(resume);
}

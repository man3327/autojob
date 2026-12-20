import multer from "multer";
import { AppError } from "./errors.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const isPdfName = (file.originalname || "").toLowerCase().endsWith(".pdf");
    const isPdfMime =
      file.mimetype === "application/pdf" || file.mimetype === "application/octet-stream";

    if (!isPdfName || !isPdfMime) {
      return cb(new AppError("A valid PDF is required.", 400, "INVALID_FILE"));
    }
    cb(null, true);
  },
});

export function uploadResumePdf(req, res, next) {
  upload.single("resume")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof AppError) {
      return next(err);
    }

    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new AppError("PDF must be 5 MB or smaller.", 400, "FILE_TOO_LARGE"));
    }

    return next(new AppError("Upload a single valid PDF resume.", 400, "INVALID_FILE"));
  });
}

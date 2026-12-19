import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import { uploadResumePdf } from "../../middleware/upload.js";
import * as resumesController from "./resumes.controller.js";

const router = Router();

router.use(protect);
router.post("/upload", uploadResumePdf, resumesController.upload);
router.get("/me", resumesController.getMine);
router.patch("/:id/profile", resumesController.updateProfile);

export default router;

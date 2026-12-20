import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as applicationsController from "./applications.controller.js";

const router = Router();
router.use(protect);

router.post("/save", applicationsController.save);
router.get("/", applicationsController.list);
router.get("/:id", applicationsController.detail);
router.post("/:id/confirm-submit", applicationsController.confirmSubmit);

export default router;

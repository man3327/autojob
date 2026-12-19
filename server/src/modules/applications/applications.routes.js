import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as applicationsController from "./applications.controller.js";

const router = Router();
router.use(protect);

router.get("/", applicationsController.list);
router.get("/:id", applicationsController.detail);

export default router;

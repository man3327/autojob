import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as notificationsController from "./notifications.controller.js";

const router = Router();
router.use(protect);

router.get("/", notificationsController.list);
router.post("/read-all", notificationsController.markRead);

export default router;

import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as usersController from "./users.controller.js";

const router = Router();

router.use(protect);
router.get("/profile", usersController.getProfile);
router.patch("/profile", usersController.updateProfile);
router.patch("/preferences", usersController.updatePreferences);

export default router;

import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as discoveryController from "../discovery/discovery.controller.js";
import * as matchingController from "./matching.controller.js";

const router = Router();
router.use(protect);

// /api/jobs and /api/jobs/matches per PPT API contract
router.get("/", discoveryController.listJobs);
router.get("/matches", matchingController.getMatches);

export default router;

import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as discoveryController from "./discovery.controller.js";

const router = Router();
router.use(protect);
router.post("/start", discoveryController.startDiscovery);

export default router;

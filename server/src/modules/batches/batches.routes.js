import { Router } from "express";
import { protect } from "../../middleware/auth.js";
import * as batchesController from "./batches.controller.js";

const router = Router();
router.use(protect);

router.get("/", batchesController.list);
router.post("/", batchesController.create);
router.post("/:id/approve", batchesController.approve);
router.post("/:id/reject", batchesController.reject);

export default router;

import * as batchesService from "./batches.service.js";

export async function list(req, res, next) {
  try {
    const batches = await batchesService.listBatches(req.user._id);
    res.json({
      success: true,
      message: `Loaded ${batches.length} batches.`,
      data: { batches },
    });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const batch = await batchesService.createBatch(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: "Approval batch created. Review and approve to queue preparation.",
      data: { batch },
    });
  } catch (err) {
    next(err);
  }
}

export async function approve(req, res, next) {
  try {
    const batch = await batchesService.approveBatch(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Batch approved. Applications are now queued for preparation.",
      data: { batch },
    });
  } catch (err) {
    next(err);
  }
}

export async function reject(req, res, next) {
  try {
    const batch = await batchesService.rejectBatch(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Batch rejected.",
      data: { batch },
    });
  } catch (err) {
    next(err);
  }
}

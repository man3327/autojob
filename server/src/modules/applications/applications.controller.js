import * as applicationsService from "./applications.service.js";

export async function save(req, res, next) {
  try {
    const applications = await applicationsService.saveJobsToApplications(
      req.user._id,
      req.body?.jobIds
    );
    res.status(201).json({
      success: true,
      message: `Saved ${applications.length} application link(s) to Apps.`,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const applications = await applicationsService.listUserApplications(req.user._id);
    res.json({
      success: true,
      message: `Loaded ${applications.length} applications.`,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
}

export async function detail(req, res, next) {
  try {
    const result = await applicationsService.getApplicationDetail(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Application detail loaded.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmSubmit(req, res, next) {
  try {
    const result = await applicationsService.markApplicationApplied(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Marked as applied.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

import * as automationEngine from "../../automation/automationEngine.js";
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

export async function prepare(req, res, next) {
  try {
    await automationEngine.prepareApplication(req.params.id, req.user._id);
    const result = await applicationsService.getApplicationDetail(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Application prepared.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmSubmit(req, res, next) {
  try {
    await automationEngine.confirmFinalSubmit(req.params.id, req.user._id);
    const result = await applicationsService.getApplicationDetail(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Application submitted and recorded.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function verification(req, res, next) {
  try {
    await automationEngine.submitManualVerification(req.params.id, req.user._id, req.body || {});
    const result = await applicationsService.getApplicationDetail(req.user._id, req.params.id);
    res.json({
      success: true,
      message: "Manual verification recorded. Ready for final confirmation.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

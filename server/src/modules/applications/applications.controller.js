import * as applicationsService from "./applications.service.js";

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

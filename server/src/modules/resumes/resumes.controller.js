import * as resumesService from "./resumes.service.js";

export async function upload(req, res, next) {
  try {
    const resume = await resumesService.processUploadedResume(req.user._id, req.file);
    res.status(201).json({
      success: true,
      message: "Resume uploaded and processed successfully.",
      data: { resume },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMine(req, res, next) {
  try {
    const resume = await resumesService.getLatestResume(req.user._id);
    res.json({
      success: true,
      message: resume ? "Active resume loaded." : "No resume uploaded yet.",
      data: { resume },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const resume = await resumesService.updateResumeProfile(
      req.user._id,
      req.params.id,
      req.body?.extractedProfile ?? req.body?.profile ?? req.body
    );
    res.json({
      success: true,
      message: "Reviewed profile saved.",
      data: { resume },
    });
  } catch (err) {
    next(err);
  }
}

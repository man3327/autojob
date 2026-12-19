import * as discoveryService from "./discovery.service.js";

export async function startDiscovery(req, res, next) {
  try {
    const result = await discoveryService.runDiscovery(req.body || {});
    res.json({
      success: true,
      message: `Discovery completed: ${result.upserted} jobs synced.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function listJobs(req, res, next) {
  try {
    const jobs = await discoveryService.searchJobs(req.query);
    res.json({
      success: true,
      message: `Loaded ${jobs.length} jobs.`,
      data: { jobs },
    });
  } catch (err) {
    next(err);
  }
}

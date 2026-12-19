import * as matchingService from "./matching.service.js";

export async function getMatches(req, res, next) {
  try {
    const matches = await matchingService.getMatchesForUser(req.user);
    res.json({
      success: true,
      message: `Computed ${matches.length} ranked job matches.`,
      data: { matches },
    });
  } catch (err) {
    next(err);
  }
}

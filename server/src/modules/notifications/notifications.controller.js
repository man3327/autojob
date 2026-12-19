import * as notificationsService from "./notifications.service.js";

export async function list(req, res, next) {
  try {
    const notifications = await notificationsService.listUserNotifications(req.user._id);
    res.json({
      success: true,
      message: "Notifications loaded.",
      data: { notifications },
    });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    await notificationsService.markAllRead(req.user._id);
    res.json({
      success: true,
      message: "All notifications marked as read.",
      data: {},
    });
  } catch (err) {
    next(err);
  }
}

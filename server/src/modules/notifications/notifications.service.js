import twilio from "twilio";
import { env } from "../../config/env.js";
import { Notification } from "../../models/Notification.js";
import { User } from "../../models/User.js";

export async function notifyUser({ userId, applicationId = null, type = "INFO", message }) {
  // Always record an in-app notification
  const inApp = await Notification.create({
    userId,
    applicationId,
    channel: "in_app",
    type,
    status: "SENT",
    message,
  });

  // Optionally send WhatsApp via Twilio if configured and user opted in
  if (env.twilioAccountSid && env.twilioAuthToken && env.twilioWhatsappFrom) {
    const user = await User.findById(userId).select("phone whatsappOptIn");
    if (user?.whatsappOptIn && user?.phone) {
      try {
        const client = twilio(env.twilioAccountSid, env.twilioAuthToken);
        const to = user.phone.startsWith("whatsapp:") ? user.phone : `whatsapp:${user.phone}`;
        const from = env.twilioWhatsappFrom.startsWith("whatsapp:")
          ? env.twilioWhatsappFrom
          : `whatsapp:${env.twilioWhatsappFrom}`;

        const msg = await client.messages.create({
          from,
          to,
          body: `ApplyPilot: ${message}`,
        });

        await Notification.create({
          userId,
          applicationId,
          channel: "whatsapp",
          type,
          status: "SENT",
          providerMessageId: msg.sid,
          message,
        });
      } catch (err) {
        await Notification.create({
          userId,
          applicationId,
          channel: "whatsapp",
          type,
          status: "FAILED",
          message: `${message} (WhatsApp error: ${err.message})`,
        });
      }
    }
  }

  return inApp;
}

export async function listUserNotifications(userId) {
  const items = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(30);
  return items.map((n) => ({
    id: n._id.toString(),
    applicationId: n.applicationId?.toString() || null,
    channel: n.channel,
    type: n.type,
    status: n.status,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt,
  }));
}

export async function markAllRead(userId) {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
}

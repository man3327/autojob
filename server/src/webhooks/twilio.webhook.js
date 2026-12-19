import { Router } from "express";
import twilio from "twilio";
import { env } from "../config/env.js";

const router = Router();

router.post("/twilio/whatsapp", (req, res) => {
  if (env.twilioAuthToken) {
    const signature = req.headers["x-twilio-signature"] || "";
    const fullUrl = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
    const valid = twilio.validateRequest(env.twilioAuthToken, signature, fullUrl, req.body || {});
    if (!valid) {
      return res.status(403).json({
        success: false,
        message: "Invalid Twilio webhook signature.",
        code: "INVALID_SIGNATURE",
      });
    }
  }

  // Acknowledge valid callback harmlessly (never log sensitive payloads)
  res.json({ success: true, message: "Webhook received.", data: {} });
});

export default router;

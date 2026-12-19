import { env } from "../../config/env.js";
import { withIsolatedContext } from "../browserManager.js";

export async function fillPermittedForm({ job, mappedFields }) {
  // For demo jobs or when Puppeteer is disabled in lightweight environments,
  // run a deterministic dry-run preparation that pauses before final submit.
  if (job.source === "demo" || !env.enablePuppeteer) {
    return {
      mode: job.source === "demo" ? "demo_flow" : "dry_run",
      filledFields: Object.keys(mappedFields).filter((k) => Boolean(mappedFields[k])),
      requiresManualAction: false,
      checkpointSummary: `Prepared application fields for ${job.title} at ${job.company}.`,
    };
  }

  return withIsolatedContext(async (page) => {
    await page.goto(job.applicationUrl, { waitUntil: "domcontentloaded", timeout: 15000 });

    // Check for CAPTCHA / OTP indicators — never bypass; pause for manual action
    const hasChallenge = await page.evaluate(() => {
      const text = document.body?.innerText?.toLowerCase() || "";
      return (
        text.includes("captcha") ||
        text.includes("verify you are human") ||
        Boolean(document.querySelector('iframe[src*="recaptcha"], iframe[src*="hcaptcha"]'))
      );
    });

    if (hasChallenge) {
      return {
        mode: "puppeteer",
        filledFields: [],
        requiresManualAction: true,
        checkpointSummary: "Verification / CAPTCHA detected on site. Waiting for user action.",
      };
    }

    const filledFields = [];
    const selectors = [
      ["firstName", 'input[name*="first"], input[id*="first"]'],
      ["lastName", 'input[name*="last"], input[id*="last"]'],
      ["email", 'input[type="email"], input[name*="email"]'],
      ["phone", 'input[type="tel"], input[name*="phone"]'],
    ];

    for (const [key, selector] of selectors) {
      const val = mappedFields[key];
      if (!val) continue;
      const el = await page.$(selector);
      if (el) {
        await el.type(val, { delay: 10 });
        filledFields.push(key);
      }
    }

    return {
      mode: "puppeteer",
      filledFields,
      requiresManualAction: false,
      checkpointSummary: `Populated ${filledFields.length} field(s) on ${job.company}. Ready for your final confirmation.`,
    };
  });
}

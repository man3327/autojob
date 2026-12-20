import fs from "node:fs";
import { env } from "../../config/env.js";
import { withIsolatedContext } from "../browserManager.js";

function getTargetApplyUrl(job) {
  const url = (job.applicationUrl || "").trim();
  if (job.source === "lever" && url && !url.endsWith("/apply")) {
    return `${url.replace(/\/$/, "")}/apply`;
  }
  return url;
}

async function detectCaptcha(page) {
  return page.evaluate(() => {
    const text = document.body?.innerText?.toLowerCase() || "";
    return (
      text.includes("verify you are human") ||
      Boolean(
        document.querySelector(
          'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="turnstile"], .g-recaptcha, .h-captcha'
        )
      )
    );
  });
}

async function populateFormOnPage(page, { job, mappedFields, resumePath }) {
  const targetUrl = getTargetApplyUrl(job);
  await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.waitForSelector("form", { timeout: 8000 }).catch(() => {});

  if (await detectCaptcha(page)) {
    return {
      requiresManualAction: true,
      filledFields: [],
      unfilledRequiredCount: 0,
      reason: "CAPTCHA or human verification detected on site. Please complete it manually.",
    };
  }

  const filledFields = [];
  const fieldSelectors = [
    ["fullName", ['input[name="name"]', 'input[id="name"]']],
    ["firstName", ['input[id="first_name"]', 'input[name*="first_name"]', 'input[name*="first"]']],
    ["lastName", ['input[id="last_name"]', 'input[name*="last_name"]', 'input[name*="last"]']],
    ["email", ['input[id="email"]', 'input[name="email"]', 'input[type="email"]', 'input[name*="email"]']],
    ["phone", ['input[id="phone"]', 'input[name="phone"]', 'input[type="tel"]', 'input[name*="phone"]']],
    ["location", ['input[name*="location"]', 'input[id*="location"]']],
  ];

  for (const [key, selectors] of fieldSelectors) {
    const val = mappedFields[key];
    if (!val) continue;
    for (const sel of selectors) {
      const el = await page.$(sel);
      if (el) {
        const currentVal = await page.evaluate((node) => node.value, el);
        if (!currentVal) {
          await el.click({ clickCount: 3 }).catch(() => {});
          await el.type(val, { delay: 8 });
          filledFields.push(key);
        }
        break;
      }
    }
  }

  // Attach the user's private PDF resume if a file input is present
  if (resumePath && fs.existsSync(resumePath)) {
    const fileInput = await page.$('input[type="file"]');
    if (fileInput) {
      await fileInput.uploadFile(resumePath);
      filledFields.push("resumePdf");
    }
  }

  // Count required visible inputs that remain empty (e.g. company-specific custom questions)
  const unfilledRequiredCount = await page.evaluate(() => {
    const required = Array.from(
      document.querySelectorAll("input[required], select[required], textarea[required]")
    );
    return required.filter((el) => {
      if (el.type === "file") return !el.files || el.files.length === 0;
      if (el.type === "checkbox" || el.type === "radio") return !el.checked;
      return !String(el.value || "").trim();
    }).length;
  });

  return {
    requiresManualAction: false,
    filledFields,
    unfilledRequiredCount,
    reason: "",
  };
}

export async function fillPermittedForm({ job, mappedFields, resumePath }) {
  if (job.source === "demo" || !env.enablePuppeteer) {
    return {
      mode: job.source === "demo" ? "demo_flow" : "dry_run",
      filledFields: Object.keys(mappedFields).filter((k) => Boolean(mappedFields[k])),
      requiresManualAction: false,
      checkpointSummary: `Prepared application fields for ${job.title} at ${job.company}.`,
    };
  }

  return withIsolatedContext(async (page) => {
    const res = await populateFormOnPage(page, { job, mappedFields, resumePath });

    if (res.requiresManualAction) {
      return {
        mode: "puppeteer",
        filledFields: res.filledFields,
        requiresManualAction: true,
        checkpointSummary: res.reason,
      };
    }

    const extraNote =
      res.unfilledRequiredCount > 0
        ? ` (${res.unfilledRequiredCount} company-specific required question(s) may need manual input.)`
        : "";

    return {
      mode: "puppeteer",
      filledFields: res.filledFields,
      requiresManualAction: res.unfilledRequiredCount > 0,
      checkpointSummary: `Populated ${res.filledFields.length} field(s) on ${job.company}.${extraNote}`,
    };
  });
}

export async function submitPermittedForm({ job, mappedFields, resumePath }) {
  if (job.source === "demo" || !env.enablePuppeteer) {
    return {
      submittedRemotely: false,
      needsManualAction: false,
      message: `Submission confirmed by user for ${job.title} (${job.source} mode).`,
    };
  }

  return withIsolatedContext(async (page) => {
    const res = await populateFormOnPage(page, { job, mappedFields, resumePath });

    if (res.requiresManualAction || res.unfilledRequiredCount > 0) {
      return {
        submittedRemotely: false,
        needsManualAction: true,
        message:
          res.reason ||
          `Company form has ${res.unfilledRequiredCount} required custom field(s). Open the job link to complete and submit directly.`,
      };
    }

    const submitBtn = await page.$(
      'button[type="submit"], input[type="submit"], #submit_app, button[data-qa="btn-submit"]'
    );
    if (!submitBtn) {
      return {
        submittedRemotely: false,
        needsManualAction: true,
        message: "Could not locate submit button on company page. Please submit via the job link.",
      };
    }

    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => {}),
      submitBtn.click(),
    ]);

    return {
      submittedRemotely: true,
      needsManualAction: false,
      message: `Submitted application form on ${job.company} (${job.title}).`,
    };
  });
}

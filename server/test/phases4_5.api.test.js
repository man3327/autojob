import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { Application } from "../src/models/Application.js";
import { ApplicationBatch } from "../src/models/ApplicationBatch.js";
import { ApplicationEvent } from "../src/models/ApplicationEvent.js";
import { AutomationTask } from "../src/models/AutomationTask.js";
import { Job } from "../src/models/Job.js";
import { Notification } from "../src/models/Notification.js";
import { Resume } from "../src/models/Resume.js";
import { User } from "../src/models/User.js";
import { buildPdf } from "./pdfFixture.js";

let server;
let baseUrl;

test.before(async () => {
  await mongoose.connect("mongodb://127.0.0.1:27017/applypilot_test_p45");
  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    Job.deleteMany({}),
    ApplicationBatch.deleteMany({}),
    Application.deleteMany({}),
    ApplicationEvent.deleteMany({}),
    AutomationTask.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  const resumes = await Resume.find({});
  for (const r of resumes) {
    await fs.unlink(path.join(env.uploadDir, r.storageKey)).catch(() => {});
  }
  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    Job.deleteMany({}),
    ApplicationBatch.deleteMany({}),
    Application.deleteMany({}),
    ApplicationEvent.deleteMany({}),
    AutomationTask.deleteMany({}),
    Notification.deleteMany({}),
  ]);
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("Phases 4 & 5 end-to-end: prepare pauses before submit, confirm-submit is idempotent, notifications recorded", async () => {
  // 1. Register + upload resume
  const reg = await (
    await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Rohan Verma", email: "rohan@test.com", password: "password123" }),
    })
  ).json();
  const token = reg.data.token;

  const pdfBuffer = await buildPdf([
    "Rohan Verma",
    "rohan@test.com | +91 9876543210",
    "Skills",
    "Node.js, Express, MongoDB, React",
  ]);
  const form = new FormData();
  form.append("resume", new Blob([pdfBuffer], { type: "application/pdf" }), "rohan.pdf");
  await fetch(`${baseUrl}/api/resumes/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  // 2. Discover demo jobs & create/approve batch
  await fetch(`${baseUrl}/api/discovery/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "demo" }),
  });

  const jobsJson = await (
    await fetch(`${baseUrl}/api/jobs`, { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  const jobId = jobsJson.data.jobs[0].id;

  const batchJson = await (
    await fetch(`${baseUrl}/api/batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ jobIds: [jobId] }),
    })
  ).json();

  await fetch(`${baseUrl}/api/batches/${batchJson.data.batch.id}/approve`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  // Wait briefly for in-process background preparation
  await new Promise((r) => setTimeout(r, 250));

  const appsJson = await (
    await fetch(`${baseUrl}/api/applications`, { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  const appId = appsJson.data.applications[0].id;

  // Ensure it paused at READY_FOR_FINAL_SUBMISSION (never auto-submitted)
  if (appsJson.data.applications[0].status === "QUEUED") {
    await fetch(`${baseUrl}/api/applications/${appId}/prepare`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  const beforeConfirm = await (
    await fetch(`${baseUrl}/api/applications/${appId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(beforeConfirm.data.application.status, "READY_FOR_FINAL_SUBMISSION");

  // 3. Explicit final submission consent
  const confirm1 = await (
    await fetch(`${baseUrl}/api/applications/${appId}/confirm-submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(confirm1.data.application.status, "SUBMITTED");
  const ref = confirm1.data.application.result.confirmationRef;
  assert.ok(ref.startsWith("AP-"));

  // 4. Idempotent retry does not change ref or fail
  const confirm2 = await (
    await fetch(`${baseUrl}/api/applications/${appId}/confirm-submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(confirm2.data.application.result.confirmationRef, ref);

  // 5. Notifications recorded
  const notifs = await (
    await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.ok(notifs.data.notifications.length >= 2);
});

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { Application } from "../src/models/Application.js";
import { ApplicationEvent } from "../src/models/ApplicationEvent.js";
import { Job } from "../src/models/Job.js";
import { JobMatch } from "../src/models/JobMatch.js";
import { Resume } from "../src/models/Resume.js";
import { User } from "../src/models/User.js";
import { buildPdf } from "./pdfFixture.js";

let server;
let baseUrl;

test.before(async () => {
  env.openaiApiKey = "";
  await mongoose.connect("mongodb://127.0.0.1:27017/applypilot_test_finder");
  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    Job.deleteMany({}),
    JobMatch.deleteMany({}),
    Application.deleteMany({}),
    ApplicationEvent.deleteMany({}),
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
    JobMatch.deleteMany({}),
    Application.deleteMany({}),
    ApplicationEvent.deleteMany({}),
  ]);
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("Job finder flow: register, upload resume, discover & match jobs, save to Apps, mark applied", async () => {
  // 1. Register user + upload resume
  const reg = await (
    await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Meera Nair",
        email: "meera@test.com",
        password: "password123",
      }),
    })
  ).json();
  const token = reg.data.token;

  const pdfBuffer = await buildPdf([
    "Meera Nair",
    "Bengaluru, India",
    "meera@test.com",
    "Skills",
    "Node.js, Express, MongoDB, React, JavaScript, REST",
  ]);
  const form = new FormData();
  form.append("resume", new Blob([pdfBuffer], { type: "application/pdf" }), "meera.pdf");
  const upRes = await fetch(`${baseUrl}/api/resumes/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  assert.equal(upRes.status, 201);

  // 2. Run discovery twice -> no duplicate jobs
  await fetch(`${baseUrl}/api/discovery/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "demo" }),
  });
  await fetch(`${baseUrl}/api/discovery/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "demo" }),
  });

  const jobsJson = await (
    await fetch(`${baseUrl}/api/jobs`, { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  assert.equal(jobsJson.data.jobs.length, 4);

  // 3. Ranked matching
  const matchJson = await (
    await fetch(`${baseUrl}/api/jobs/matches`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(matchJson.data.matches.length, 4);
  assert.ok(matchJson.data.matches[0].score >= matchJson.data.matches[1].score);

  const topJobId = matchJson.data.matches[0].jobId;

  // 4. Save directly to Apps
  const saveRes = await fetch(`${baseUrl}/api/applications/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ jobIds: [topJobId] }),
  });
  assert.equal(saveRes.status, 201);
  const saveJson = await saveRes.json();
  assert.equal(saveJson.data.applications.length, 1);
  const appId = saveJson.data.applications[0].id;
  assert.ok(saveJson.data.applications[0].job.applicationUrl);

  // 5. Mark as Applied (idempotent)
  const applied1 = await (
    await fetch(`${baseUrl}/api/applications/${appId}/confirm-submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(applied1.data.application.status, "SUBMITTED");
  const ref = applied1.data.application.result.confirmationRef;
  assert.ok(ref.startsWith("AP-"));

  const applied2 = await (
    await fetch(`${baseUrl}/api/applications/${appId}/confirm-submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(applied2.data.application.result.confirmationRef, ref);
});

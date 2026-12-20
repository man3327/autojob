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
import { Job } from "../src/models/Job.js";
import { JobMatch } from "../src/models/JobMatch.js";
import { Resume } from "../src/models/Resume.js";
import { User } from "../src/models/User.js";
import { buildPdf } from "./pdfFixture.js";

let server;
let baseUrl;

test.before(async () => {
  env.openaiApiKey = "";
  await mongoose.connect("mongodb://127.0.0.1:27017/applypilot_test_p23");
  await Promise.all([
    User.deleteMany({}),
    Resume.deleteMany({}),
    Job.deleteMany({}),
    JobMatch.deleteMany({}),
    ApplicationBatch.deleteMany({}),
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
    ApplicationBatch.deleteMany({}),
    Application.deleteMany({}),
    ApplicationEvent.deleteMany({}),
  ]);
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("Phases 2 & 3 end-to-end: discovery dedupe, matching, batch reject & approve", async () => {
  // 1. Register user + upload resume
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Meera Nair",
      email: "meera@test.com",
      password: "password123",
    }),
  });
  assert.equal(regRes.status, 201);
  const token = (await regRes.json()).data.token;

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
  const d1 = await fetch(`${baseUrl}/api/discovery/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "demo" }),
  });
  assert.equal(d1.status, 200);
  const d1Json = await d1.json();
  assert.equal(d1Json.data.upserted, 4);

  const d2 = await fetch(`${baseUrl}/api/discovery/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "demo" }),
  });
  assert.equal(d2.status, 200);

  const jobsRes = await fetch(`${baseUrl}/api/jobs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const jobsJson = await jobsRes.json();
  assert.equal(jobsJson.data.jobs.length, 4);

  // 3. Ranked matching
  const matchRes = await fetch(`${baseUrl}/api/jobs/matches`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(matchRes.status, 200);
  const matchJson = await matchRes.json();
  assert.equal(matchJson.data.matches.length, 4);
  assert.ok(matchJson.data.matches[0].score >= matchJson.data.matches[1].score);
  assert.ok(matchJson.data.matches[0].breakdown);

  const topJobId = matchJson.data.matches[0].jobId;
  const secondJobId = matchJson.data.matches[1].jobId;

  // 4. Create batch and reject it -> no applications created
  const batch1Res = await fetch(`${baseUrl}/api/batches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name: "Reject Test Batch", jobIds: [secondJobId] }),
  });
  assert.equal(batch1Res.status, 201);
  const batch1Id = (await batch1Res.json()).data.batch.id;

  const rejRes = await fetch(`${baseUrl}/api/batches/${batch1Id}/reject`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(rejRes.status, 200);
  assert.equal((await rejRes.json()).data.batch.status, "REJECTED");

  const appsBeforeApprove = await (
    await fetch(`${baseUrl}/api/applications`, { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  assert.equal(appsBeforeApprove.data.applications.length, 0);

  // 5. Create batch and approve it -> creates QUEUED application + audit event
  const batch2Res = await fetch(`${baseUrl}/api/batches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name: "Approve Test Batch", jobIds: [topJobId] }),
  });
  assert.equal(batch2Res.status, 201);
  const batch2Id = (await batch2Res.json()).data.batch.id;

  const appRes = await fetch(`${baseUrl}/api/batches/${batch2Id}/approve`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(appRes.status, 200);
  assert.equal((await appRes.json()).data.batch.status, "APPROVED");

  const appsAfter = await (
    await fetch(`${baseUrl}/api/applications`, { headers: { Authorization: `Bearer ${token}` } })
  ).json();
  assert.equal(appsAfter.data.applications.length, 1);
  assert.ok(
    ["QUEUED", "INITIALIZING", "FILLING_FORM", "READY_FOR_FINAL_SUBMISSION"].includes(
      appsAfter.data.applications[0].status
    )
  );

  const appId = appsAfter.data.applications[0].id;
  const detailJson = await (
    await fetch(`${baseUrl}/api/applications/${appId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.ok(detailJson.data.events.length >= 1);
  assert.equal(detailJson.data.events[0].toStatus, "READY_FOR_FINAL_SUBMISSION");

  // Allow in-process background preparation to settle before test teardown
  await new Promise((r) => setTimeout(r, 200));
});

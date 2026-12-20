import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import mongoose from "mongoose";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { Resume } from "../src/models/Resume.js";
import { User } from "../src/models/User.js";
import { buildPdf } from "./pdfFixture.js";

let server;
let baseUrl;

test.before(async () => {
  env.openaiApiKey = "";
  await mongoose.connect("mongodb://127.0.0.1:27017/applypilot_test");
  await User.deleteMany({});
  await Resume.deleteMany({});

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
  await User.deleteMany({});
  await Resume.deleteMany({});
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test("Phase 1 end-to-end: auth, PDF upload, review/edit, and ownership isolation", async () => {
  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.success, true);

  // 2. Unauthenticated upload returns 401
  const unauthRes = await fetch(`${baseUrl}/api/resumes/upload`, { method: "POST" });
  assert.equal(unauthRes.status, 401);

  // 3. Invalid JWT returns 401
  const badJwtRes = await fetch(`${baseUrl}/api/resumes/me`, {
    headers: { Authorization: "Bearer invalid.jwt.token" },
  });
  assert.equal(badJwtRes.status, 401);

  // 4. Register User A
  const regA = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Aarav Sharma",
      email: "aarav@test.com",
      password: "password123",
    }),
  });
  assert.equal(regA.status, 201);
  const regAJson = await regA.json();
  const tokenA = regAJson.data.token;
  assert.ok(tokenA);

  // 5. Wrong file type rejected safely
  const badForm = new FormData();
  badForm.append("resume", new Blob(["hello"], { type: "text/plain" }), "notes.txt");
  const badFileRes = await fetch(`${baseUrl}/api/resumes/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenA}` },
    body: badForm,
  });
  assert.equal(badFileRes.status, 400);

  // 6. Valid PDF upload
  const pdfBuffer = await buildPdf([
    "Aarav Sharma",
    "Bengaluru, India",
    "aarav@test.com | +91 9876543210",
    "Skills",
    "JavaScript, React, Node.js, MongoDB",
    "Education",
    "B.Tech Computer Science - IIT Delhi (2020 - 2024)",
  ]);
  const goodForm = new FormData();
  goodForm.append("resume", new Blob([pdfBuffer], { type: "application/pdf" }), "aarav-resume.pdf");

  const uploadRes = await fetch(`${baseUrl}/api/resumes/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenA}` },
    body: goodForm,
  });
  assert.equal(uploadRes.status, 201);
  const uploadJson = await uploadRes.json();
  assert.equal(uploadJson.data.resume.parsingStatus, "COMPLETED");
  const resumeId = uploadJson.data.resume.id;

  // 7. User A edits and saves profile
  const patchRes = await fetch(`${baseUrl}/api/resumes/${resumeId}/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      extractedProfile: {
        ...uploadJson.data.resume.extractedProfile,
        location: "Bengaluru, KA",
        skills: ["JavaScript", "React", "Node.js", "MongoDB", "Express"],
      },
    }),
  });
  assert.equal(patchRes.status, 200);
  const patchJson = await patchRes.json();
  assert.equal(patchJson.data.resume.extractedProfile.location, "Bengaluru, KA");
  assert.ok(patchJson.data.resume.reviewedAt);

  // 8. Register User B and verify User B cannot read or edit User A's resume
  const regB = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "User B",
      email: "userb@test.com",
      password: "password123",
    }),
  });
  const tokenB = (await regB.json()).data.token;

  const getBRes = await fetch(`${baseUrl}/api/resumes/me`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  const getBJson = await getBRes.json();
  assert.equal(getBJson.data.resume, null);

  const patchBRes = await fetch(`${baseUrl}/api/resumes/${resumeId}/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({ extractedProfile: { fullName: "Hacked" } }),
  });
  assert.equal(patchBRes.status, 404);
});

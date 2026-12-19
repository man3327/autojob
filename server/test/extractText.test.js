import test from "node:test";
import assert from "node:assert/strict";
import { extractTextFromPdf } from "../src/services/pdfExtractor.js";
import { buildPdf } from "./pdfFixture.js";

const lines = [
  "Aarav Sharma",
  "Bengaluru, India",
  "aarav.sharma@example.com",
  "Skills",
  "JavaScript, React, Node.js",
];

test("reads text from a simple PDF", async () => {
  const text = await extractTextFromPdf(await buildPdf(lines));
  assert.match(text, /Aarav Sharma/);
  assert.match(text, /aarav.sharma@example.com/);
  assert.match(text, /JavaScript/);
});

test("rejects a file that is not a PDF", async () => {
  await assert.rejects(extractTextFromPdf(Buffer.from("hello resume")), /PDF/);
});

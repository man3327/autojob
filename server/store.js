import fs from "node:fs/promises";
import path from "node:path";

const dataDir = path.resolve("data");
const profilePath = path.join(dataDir, "profile.json");

async function ensureDataDir() {
  await fs.mkdir(dataDir, { recursive: true });
}

export async function readSavedResume() {
  try {
    const raw = await fs.readFile(profilePath, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export async function saveResume(record) {
  await ensureDataDir();
  const next = {
    ...record,
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(profilePath, JSON.stringify(next, null, 2));
  return next;
}

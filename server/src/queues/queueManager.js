import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env.js";
import { prepareApplication } from "../automation/automationEngine.js";

let redisConnection = null;
let prepQueue = null;

export function getRedisConnection() {
  if (!env.redisUrl) return null;
  if (!redisConnection) {
    redisConnection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  }
  return redisConnection;
}

export async function enqueueApplicationPreparation(applicationId, userId) {
  const conn = getRedisConnection();
  if (conn) {
    if (!prepQueue) {
      prepQueue = new Queue("application-preparation", { connection: conn });
    }
    await prepQueue.add(
      "prepare",
      { applicationId: applicationId.toString(), userId: userId.toString() },
      { attempts: 2, backoff: { type: "exponential", delay: 2000 } }
    );
    return { mode: "bullmq" };
  }

  // Lightweight fallback when REDIS_URL is not configured
  setImmediate(() => {
    prepareApplication(applicationId, userId).catch((err) => {
      console.error("[InProcessWorker] Preparation failed:", err.message);
    });
  });
  return { mode: "in_process" };
}

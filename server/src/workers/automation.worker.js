import { Worker } from "bullmq";
import { prepareApplication } from "../automation/automationEngine.js";
import { getRedisConnection } from "../queues/queueManager.js";

let worker = null;

export function startAutomationWorker() {
  const conn = getRedisConnection();
  if (!conn) return null;

  if (!worker) {
    worker = new Worker(
      "application-preparation",
      async (job) => {
        const { applicationId, userId } = job.data;
        await prepareApplication(applicationId, userId);
      },
      { connection: conn, concurrency: 2 }
    );

    worker.on("failed", (job, err) => {
      console.error(`[BullMQ] Job ${job?.id} failed:`, err.message);
    });
  }
  return worker;
}

export async function stopAutomationWorker() {
  if (worker) {
    await worker.close();
    worker = null;
  }
}

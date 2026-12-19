import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { initSocket } from "./sockets/socket.js";
import { startAutomationWorker, stopAutomationWorker } from "./workers/automation.worker.js";

async function start() {
  try {
    await connectDB();

    const httpServer = http.createServer(app);
    initSocket(httpServer);
    startAutomationWorker();

    httpServer.listen(env.port, () => {
      console.log(`ApplyPilot server listening on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      await stopAutomationWorker();
      httpServer.close(() => process.exit(0));
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();

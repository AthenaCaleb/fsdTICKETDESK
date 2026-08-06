import http from "http";
import app from "./src/app.js";
import config from "./src/config/index.js";
import connectDB from "./src/config/db.js";
import initSocket from "./src/sockets/index.js";
import logger from "./src/utils/logger.js";

async function start() {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(config.port, () => {
    logger.info(
      `TicketDesk API listening on port ${config.port} [${config.nodeEnv}]`,
    );
    logger.info(
      `Swagger docs available at http://localhost:${config.port}/api-docs`,
    );
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down gracefully`);
    httpServer.close(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  logger.error(`Fatal startup error: ${err.message}`, { stack: err.stack });
  process.exit(1);
});

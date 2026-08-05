import path from "path";
import dotenv from "dotenv";

// Load the appropriate .env file before anything else reads process.env.
// NODE_ENV drives which physical file we load; dev.js/prod.js (loaded by
// index.js) then apply defaults/overrides that are appropriate per-environment.
dotenv.config({
  path: path.resolve(process.cwd(), process.env.ENV_FILE || ".env"),
});

export default {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/ticketdesk",
  jwtSecret: process.env.JWT_SECRET || "dev-only-insecure-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || "dev-only-insecure-refresh-secret",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  maxUploadSizeMb: parseInt(process.env.MAX_UPLOAD_SIZE_MB, 10) || 5,
  authRateLimit: {
    windowMinutes:
      parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MINUTES, 10) || 15,
    maxAttempts: parseInt(process.env.AUTH_RATE_LIMIT_MAX_ATTEMPTS, 10) || 5,
  },
  accountLock: {
    maxAttempts: parseInt(process.env.ACCOUNT_LOCK_MAX_ATTEMPTS, 10) || 5,
    durationMinutes:
      parseInt(process.env.ACCOUNT_LOCK_DURATION_MINUTES, 10) || 15,
  },
  logLevel: process.env.LOG_LEVEL || "info",
};

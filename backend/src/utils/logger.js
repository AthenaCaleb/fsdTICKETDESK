import fs from 'fs';
import path from 'path';
import winston from 'winston';

// Winston is the technical/operational logger (app lifecycle, errors, stack
// traces) - this is distinct from the ActivityLog Mongoose collection, which
// is a business-level audit trail shown to end users inside the product
// itself (see models/ActivityLog.js). Do not conflate the two: Winston logs
// go to log files/console for engineers and ops, ActivityLog rows are
// domain events surfaced in the ticket UI.
const logsDir = path.resolve(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const consoleFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} [${level}]: ${stack || message}${metaStr}`;
  })
);

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(timestamp(), errors({ stack: true }), json()),
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
    }),
  ],
  exitOnError: false,
});

// Console output everywhere except test runs, to keep Jest output clean.
if (process.env.NODE_ENV !== 'test') {
  logger.add(
    new winston.transports.Console({
      format: consoleFormat,
    })
  );
}

export default logger;

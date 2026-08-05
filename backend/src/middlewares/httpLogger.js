import fs from 'fs';
import path from 'path';
import morgan from 'morgan';
import config from '../config/index.js';

/**
 * Morgan handles HTTP access logging (method, path, status, response time).
 * This is purely transport-level noise for ops/debugging - console in dev
 * for fast feedback, appended to logs/access.log in production so it
 * survives process restarts and can be shipped to a log aggregator.
 */
function buildHttpLogger() {
  if (config.nodeEnv === 'production') {
    const logsDir = path.resolve(process.cwd(), 'logs');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    const accessLogStream = fs.createWriteStream(path.join(logsDir, 'access.log'), { flags: 'a' });
    return morgan('combined', { stream: accessLogStream });
  }

  if (config.nodeEnv === 'test') {
    return (req, res, next) => next();
  }

  return morgan('dev');
}

export default buildHttpLogger();

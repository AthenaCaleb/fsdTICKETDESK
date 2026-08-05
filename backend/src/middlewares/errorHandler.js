import config from '../config/index.js';
import logger from '../utils/logger.js';
import { fail } from '../utils/response.js';

/**
 * Centralized error-handling middleware - must be registered last, after
 * every route. Anything asyncHandler forwards via next(err) lands here.
 * Recognized ApiError instances keep their intended statusCode/message;
 * anything else (a genuine bug) is logged with full context and collapsed
 * to a generic 500 so internals/stack traces never leak to the client.
 */
export default function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const statusCode = err.isApiError ? err.statusCode : 500;
  const message = err.isApiError ? err.message : 'Internal server error';
  const details = err.isApiError ? err.details : null;

  logger.error(message, {
    statusCode,
    route: `${req.method} ${req.originalUrl}`,
    userId: req.user ? req.user.id : undefined,
    stack: err.stack,
  });

  const responseDetails = config.nodeEnv === 'production' ? details : details || { stack: err.stack };

  return fail(res, statusCode, message, responseDetails);
}

import ApiError from '../utils/ApiError.js';

/**
 * POST /api/tickets requires an `x-request-id` header from the caller.
 * This gives us an idempotency/tracing key supplied by the client (e.g. so
 * a retried request from a flaky mobile network can be correlated in logs
 * back to the same logical submission) - it is echoed into ActivityLog
 * metadata by the controller, not generated server-side.
 */
export default function requireRequestId(req, res, next) {
  const requestId = req.headers['x-request-id'];
  if (!requestId || typeof requestId !== 'string' || !requestId.trim()) {
    return next(ApiError.badRequest('Missing required header: x-request-id'));
  }
  req.requestId = requestId;
  next();
}

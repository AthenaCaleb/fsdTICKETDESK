/**
 * Thrown anywhere in the service/controller layer to signal an
 * intentional, expected failure (bad input, forbidden action, not found,
 * illegal state transition, locked account, etc). The centralized error
 * handler recognizes this class and uses its statusCode/details verbatim
 * instead of masking it as a 500 - unrecognized errors (real bugs) still
 * collapse to a generic 500.
 */
class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isApiError = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, details = null) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'Forbidden') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Not found') {
    return new ApiError(404, message);
  }

  static conflict(message, details = null) {
    return new ApiError(409, message, details);
  }

  static locked(message = 'Account is temporarily locked', details = null) {
    return new ApiError(423, message, details);
  }
}

export default ApiError;

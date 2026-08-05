import ApiError from '../utils/ApiError.js';

// Catches any request that didn't match a route, so unknown endpoints still
// go through the shared error format instead of Express's default HTML 404.
export default function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

import ApiError from '../utils/ApiError.js';

/** Generic role gate for routes that aren't ticket-scoped (see permit.js for those). */
export default function requireRole(...allowedRoles) {
  return function requireRoleMiddleware(req, res, next) {
    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden(`This action requires one of the following roles: ${allowedRoles.join(', ')}`));
    }
    next();
  };
}

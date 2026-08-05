import { validationResult } from 'express-validator';
import { fail } from '../utils/response.js';

/**
 * Runs after an express-validator chain. Any validation failure short-
 * circuits with 400 + the shared error format, before the request ever
 * reaches a controller - controllers can assume req.body/query/params are
 * already well-formed.
 */
export default function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return fail(
      res,
      400,
      'Validation failed',
      errors.array().map((e) => ({ field: e.path, message: e.msg }))
    );
  }
  next();
}

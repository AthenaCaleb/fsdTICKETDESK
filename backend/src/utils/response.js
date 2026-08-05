/**
 * Shared response envelope. Every controller in the codebase responds through
 * one of these two helpers so API consumers (frontend, Postman, students
 * reading the answer key) can rely on one consistent shape everywhere.
 */

export function success(res, data = null, message = 'OK', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function fail(res, statusCode = 500, message = 'Something went wrong', details = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    details,
  });
}

/**
 * Wraps an async Express handler so any rejected promise is forwarded to
 * next(err) automatically. Every controller in the codebase is wrapped with
 * this - no repeated try/catch blocks anywhere.
 */
export default function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

import asyncHandler from '../middlewares/asyncHandler.js';
import * as notificationService from '../services/notificationService.js';
import { success } from '../utils/response.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listForUser(req.user.id, req.query);
  return success(res, result, 'Notifications fetched');
});

// TODO(STUDENT): Retrofit this controller onto the shared response/error
// format used by every other controller in the app (listNotifications
// above is the already-working example to mirror).
// Pattern to follow: wrap the handler in asyncHandler(...) instead of a
// manual try/catch, and call success(res, data, message) instead of a raw
// res.json(...).
// Why this matters: the try/catch below swallows any error from
// notificationService.markRead() (e.g. ApiError.notFound() when the id
// doesn't exist) - it never calls next(err), so the request just hangs
// instead of returning a clean error response.
// Test it: PATCH /api/notifications/<a-real-id>/read should keep working.
// PATCH /api/notifications/<a-made-up-but-validly-shaped-id>/read should
// return a clean 404 once retrofitted - right now it hangs instead.
export const markRead = async (req, res) => {
  try {
    const notification = await notificationService.markRead(req.params.id, req.user.id);
    res.json({ data: notification });
  } catch (err) {
    console.error(err); // eslint-disable-line no-console
  }
};

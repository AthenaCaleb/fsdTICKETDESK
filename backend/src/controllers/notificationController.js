import asyncHandler from '../middlewares/asyncHandler.js';
import * as notificationService from '../services/notificationService.js';
import { success } from '../utils/response.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listForUser(req.user.id, req.query);
  return success(res, result, 'Notifications fetched');
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markRead(req.params.id, req.user.id);
  return success(res, notification, 'Notification marked as read');
});

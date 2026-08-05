import Notification from '../models/Notification.js';
import { getIO } from '../sockets/io.js';
import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

/**
 * Creates a Notification row and pushes it over the recipient's personal
 * Socket.io room (`user:{userId}`, joined in sockets/index.js on connect)
 * so the frontend bell updates live without polling. The DB write always
 * happens regardless of whether the recipient is currently connected;
 * the socket push is best-effort on top of that.
 */
export async function notify(recipientId, type, ticketId, message) {
  const notification = await Notification.create({
    recipient: recipientId,
    type,
    ticket: ticketId,
    message,
  });

  try {
    getIO().to(`user:${recipientId}`).emit('notification:new', {
      id: notification._id,
      type: notification.type,
      ticket: notification.ticket,
      message: notification.message,
      read: notification.read,
      createdAt: notification.createdAt,
    });
  } catch (err) {
    // Socket.io not initialized (e.g. some unit test contexts) - the
    // notification is already persisted, so this is non-fatal.
    logger.warn(`Skipped real-time notification push: ${err.message}`);
  }

  return notification;
}

export async function listForUser(userId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find({ recipient: userId })
      // unread-first, then newest-first
      .sort({ read: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('ticket', 'title status'),
    Notification.countDocuments({ recipient: userId }),
    Notification.countDocuments({ recipient: userId, read: false }),
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    unreadCount,
  };
}

export async function markRead(notificationId, userId) {
  const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
  if (!notification) {
    throw ApiError.notFound('Notification not found');
  }
  notification.read = true;
  await notification.save();
  return notification;
}

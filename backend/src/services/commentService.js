import Comment from '../models/Comment.js';
import * as activityLogService from './activityLogService.js';
import * as notificationService from './notificationService.js';

export async function addComment(user, ticket, message, requestId) {
  const comment = await Comment.create({
    ticket: ticket._id,
    author: user.id,
    message,
  });

  await activityLogService.record(ticket._id, 'commented', user.id, {
    commentId: comment._id,
    requestId,
  });

  const notifyTargets = new Set();
  if (ticket.createdBy) notifyTargets.add(ticket.createdBy.toString());
  if (ticket.assignedTo) notifyTargets.add(ticket.assignedTo.toString());
  notifyTargets.delete(user.id);

  await Promise.all(
    [...notifyTargets].map((recipientId) =>
      notificationService.notify(
        recipientId,
        'new_comment',
        ticket._id,
        `New comment on ticket "${ticket.title}"`
      )
    )
  );

  return comment.populate('author', 'name email role');
}

export async function listComments(ticketId) {
  return Comment.find({ ticket: ticketId })
    .sort({ createdAt: 1 })
    .populate('author', 'name email role');
}

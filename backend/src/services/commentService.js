import Comment from '../models/Comment.js';
import * as activityLogService from './activityLogService.js';
import * as notificationService from './notificationService.js';

export async function addComment(user, ticket, message) {
  const comment = await Comment.create({
    ticket: ticket._id,
    author: user.id,
    message,
  });

  await activityLogService.record(ticket._id, 'commented', user.id, { commentId: comment._id });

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

// TODO(STUDENT): This currently returns each comment's `author` as a raw
// Mongo ObjectId string instead of the actual user (name/email/role).
// Build: add `.populate('author', 'name email role')` to this query.
// Pattern to follow: `Comment.author` is already declared with
// `ref: 'User'` in models/Comment.js (that part's done) - populate just
// needs to be called at query time, exactly like addComment() a few
// lines up in this same file already does after creating a comment
// (`comment.populate('author', 'name email role')`), and exactly like
// listMessages() does in services/chatService.js for chat senders.
// Test it: GET /api/tickets/:id/comments - each comment's `author` field
// should be an object with name/email/role, not a bare id string. The
// frontend (TicketDetail.jsx) already expects the populated shape
// (`c.author?.name`) - until this is fixed, comments will list but show
// a blank author name.
export async function listComments(ticketId) {
  return Comment.find({ ticket: ticketId })
    .sort({ createdAt: 1 });
}

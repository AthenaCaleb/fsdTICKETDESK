import ChatMessage from '../models/ChatMessage.js';
import * as activityLogService from './activityLogService.js';
import * as notificationService from './notificationService.js';
import { getIO } from '../sockets/io.js';
import logger from '../utils/logger.js';

/**
 * Persists a chat message and broadcasts it to the ticket's Socket.io room.
 * Persistence and real-time broadcast intentionally coexist: Socket.io
 * gives instant delivery to anyone currently viewing the ticket, but a
 * client that connects later (or refreshes) has no way to replay socket
 * events it missed, so REST (GET /api/tickets/:id/chat) reads the same
 * ChatMessage collection as the source of truth. Socket.io is a transport
 * for freshness, not the data's home.
 */
export async function sendMessage(user, ticket, message) {
  const chatMessage = await ChatMessage.create({
    ticket: ticket._id,
    sender: user.id,
    message,
  });

  await chatMessage.populate('sender', 'name email role');

  await activityLogService.record(ticket._id, 'chat_message_sent', user.id, {
    chatMessageId: chatMessage._id,
  });

  const room = `ticket:${ticket._id}`;
  const io = getIO();

  const payload = {
    id: chatMessage._id,
    ticket: chatMessage.ticket,
    sender: chatMessage.sender,
    message: chatMessage.message,
    createdAt: chatMessage.createdAt,
  };

  io.to(room).emit('chat:message', payload);

  // TODO(STUDENT): Wire the chat -> notification bridge for offline
  // participants. Right now, live chat works fine for anyone currently
  // viewing the ticket (the io.to(room).emit() above), but a participant
  // who isn't currently connected to this room gets no bell notification
  // at all when a message arrives.
  //
  // Build:
  //   1. Figure out who the ticket's participants are (its creator and
  //      its assigned agent), minus the sender themself.
  //   2. Figure out who among them is *currently connected* to this room -
  //      `io.in(room).fetchSockets()` returns the connected sockets; each
  //      socket's `.data.userId` (set during the handshake - see
  //      sockets/index.js) tells you who's behind it.
  //   3. For everyone in (1) who is NOT in (2), call
  //      `notificationService.notify(recipientId, 'new_chat_message',
  //      ticket._id, someMessage)` - see services/ticketService.js's
  //      changeStatus() for the exact same "build a target list, notify
  //      each one" pattern already built there.
  //
  // Pattern to follow: ticketService.js's changeStatus() function builds
  // a notifyTargets Set from ticket.createdBy/ticket.assignedTo, deletes
  // the acting user, and Promise.all()s a notify() call per target -
  // mirror that shape here, with the added "are they currently connected"
  // filter step.
  // Test it: open a ticket's chat as the assigned Agent in one browser
  // and DON'T open it as the Requester in another. Send a message as the
  // Agent - the Requester's Notification Bell should get a live
  // 'new_chat_message' entry (check by loading/refreshing their session)
  // once this is implemented. Right now nothing arrives.

  return chatMessage;
}

export async function listMessages(ticketId) {
  return ChatMessage.find({ ticket: ticketId })
    .sort({ createdAt: 1 })
    .populate('sender', 'name email role');
}

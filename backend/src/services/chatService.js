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

  // Notify participants who are not currently connected to this room, so
  // they still get a bell notification even if they're elsewhere in the app.
  const roomSockets = await io.in(room).fetchSockets();
  const connectedUserIds = new Set(roomSockets.map((s) => s.data.userId));

  const participants = new Set();
  if (ticket.createdBy) participants.add(ticket.createdBy.toString());
  if (ticket.assignedTo) participants.add(ticket.assignedTo.toString());
  participants.delete(user.id);

  const offlineParticipants = [...participants].filter((id) => !connectedUserIds.has(id));

  await Promise.all(
    offlineParticipants.map((recipientId) =>
      notificationService.notify(
        recipientId,
        'new_chat_message',
        ticket._id,
        `New chat message on ticket "${ticket.title}"`
      )
    )
  ).catch((err) => logger.warn(`Failed to send chat notifications: ${err.message}`));

  return chatMessage;
}

export async function listMessages(ticketId) {
  return ChatMessage.find({ ticket: ticketId })
    .sort({ createdAt: 1 })
    .populate('sender', 'name email role');
}

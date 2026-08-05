import Ticket from '../models/Ticket.js';
import * as permissions from '../utils/ticketPermissions.js';
import * as chatService from '../services/chatService.js';
import logger from '../utils/logger.js';

/**
 * One Socket.io room per ticket (`ticket:{ticketId}`), joined on the
 * ticket-detail page mount and left on unmount. Room membership is
 * re-checked against the same permission matrix used by the REST layer
 * (utils/ticketPermissions.js) on every join and every message send - a
 * Requester cannot join (or send into) a room for a ticket they don't own
 * just because they know the ticket id.
 */
export default function registerChatHandlers(io, socket) {
  socket.on('ticket:join', async ({ ticketId }, ack) => {
    try {
      const ticket = await Ticket.findById(ticketId);
      if (!ticket) {
        return ack?.({ ok: false, error: 'Ticket not found' });
      }

      const user = { id: socket.data.userId, role: socket.data.role };
      if (!permissions.canChatOnTicket(user, ticket)) {
        return ack?.({ ok: false, error: 'Not permitted to join this ticket room' });
      }

      socket.join(`ticket:${ticketId}`);
      ack?.({ ok: true });
    } catch (err) {
      logger.error(`ticket:join failed: ${err.message}`);
      ack?.({ ok: false, error: 'Failed to join ticket room' });
    }
  });

  socket.on('ticket:leave', ({ ticketId }) => {
    socket.leave(`ticket:${ticketId}`);
  });

  socket.on('chat:send', async ({ ticketId, message }, ack) => {
    try {
      const ticket = await Ticket.findById(ticketId);
      if (!ticket) {
        return ack?.({ ok: false, error: 'Ticket not found' });
      }

      const user = { id: socket.data.userId, role: socket.data.role };
      if (!permissions.canChatOnTicket(user, ticket)) {
        return ack?.({ ok: false, error: 'Not permitted to chat on this ticket' });
      }

      if (typeof message !== 'string' || !message.trim()) {
        return ack?.({ ok: false, error: 'Message cannot be empty' });
      }

      // sendMessage persists to ChatMessage and broadcasts 'chat:message'
      // to the room itself - Socket.io here is purely the delivery
      // transport, the database write is the source of truth (see
      // services/chatService.js for the full rationale).
      const saved = await chatService.sendMessage(user, ticket, message.trim());
      ack?.({ ok: true, id: saved._id });
    } catch (err) {
      logger.error(`chat:send failed: ${err.message}`);
      ack?.({ ok: false, error: 'Failed to send message' });
    }
  });
}

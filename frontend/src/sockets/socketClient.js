import { io } from 'socket.io-client';
import { getAccessToken } from '../services/tokenStorage';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

/**
 * Lazily creates the single Socket.io connection for the whole app, once
 * login has succeeded. The JWT is sent via the `auth` handshake payload -
 * the backend verifies it on every connection attempt (see
 * backend/src/sockets/index.js), not just once on page load.
 */
export function connectSocket() {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token: getAccessToken() },
    autoConnect: true,
    reconnection: true,
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket() {
  return socket;
}

export function joinTicketRoom(ticketId) {
  return new Promise((resolve, reject) => {
    if (!socket) return reject(new Error('Socket not connected'));
    socket.emit('ticket:join', { ticketId }, (ack) => {
      if (ack?.ok) resolve(ack);
      else reject(new Error(ack?.error || 'Failed to join ticket room'));
    });
  });
}

export function leaveTicketRoom(ticketId) {
  socket?.emit('ticket:leave', { ticketId });
}

export function sendChatMessage(ticketId, message) {
  return new Promise((resolve, reject) => {
    if (!socket) return reject(new Error('Socket not connected'));
    socket.emit('chat:send', { ticketId, message }, (ack) => {
      if (ack?.ok) resolve(ack);
      else reject(new Error(ack?.error || 'Failed to send message'));
    });
  });
}

export function onChatMessage(handler) {
  socket?.on('chat:message', handler);
  return () => socket?.off('chat:message', handler);
}

export function onNotification(handler) {
  socket?.on('notification:new', handler);
  return () => socket?.off('notification:new', handler);
}

/**
 * Thin registry holding the single Socket.io server instance created in
 * server.js. Services (notificationService, chatService) need to emit
 * real-time events but must not import server.js directly (that would be
 * a circular dependency: server.js -> app.js -> routes -> services ->
 * server.js). They import this registry instead.
 */
let ioInstance = null;

export function init(io) {
  ioInstance = io;
}

export function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.io has not been initialized yet');
  }
  return ioInstance;
}

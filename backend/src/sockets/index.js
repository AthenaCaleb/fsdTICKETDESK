import { Server } from 'socket.io';
import config from '../config/index.js';
import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import * as ioRegistry from './io.js';
import registerChatHandlers from './chatSocket.js';

/**
 * Handshake authentication: the JWT is verified here, on every connection
 * attempt, not just once on the initial page load. This is what stops a
 * Requester from crafting a raw socket connection to a ticket they don't
 * own - REST auth alone would only protect the page that issues the
 * initial fetch, not a long-lived socket connection made afterwards. Only
 * access tokens are accepted here (never a refresh token).
 */
async function socketAuthMiddleware(socket, next) {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const payload = verifyAccessToken(token);
    if (payload.type !== 'access') {
      return next(new Error('Token is not an access token'));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new Error('User account no longer exists'));
    }

    socket.data.userId = user._id.toString();
    socket.data.role = user.role;
    socket.data.name = user.name;
    next();
  } catch (err) {
    next(new Error('Invalid or expired token'));
  }
}

export default function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: config.frontendOrigin,
      credentials: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    logger.info(`Socket connected: user=${socket.data.userId} socket=${socket.id}`);

    // Personal room for real-time notification pushes (see
    // services/notificationService.js), separate from any ticket chat room.
    socket.join(`user:${socket.data.userId}`);

    registerChatHandlers(io, socket);

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: user=${socket.data.userId} reason=${reason}`);
    });
  });

  ioRegistry.init(io);
  return io;
}

import { Server } from 'socket.io';
import logger from '../utils/logger.js';

let io;
const connectedUsers = new Map(); // key: userId, value: array of socket ids

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Join room when user identifies themselves
    socket.on('identify', (userId) => {
      if (userId) {
        socket.userId = userId;
        if (!connectedUsers.has(userId)) {
          connectedUsers.set(userId, []);
        }
        connectedUsers.get(userId).push(socket.id);
        logger.info(`Socket ${socket.id} mapped to User ${userId}`);
        
        // Join user-specific room
        socket.join(userId);
      }
    });

    // Handle manual disconnect
    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      if (socket.userId && connectedUsers.has(socket.userId)) {
        const userSockets = connectedUsers.get(socket.userId);
        const index = userSockets.indexOf(socket.id);
        if (index > -1) {
          userSockets.splice(index, 1);
        }
        if (userSockets.length === 0) {
          connectedUsers.delete(socket.userId);
        }
      }
    });
  });

  return io;
};

/**
 * Send real-time notification to a specific user
 * @param {String} userId - Recipient User ID
 * @param {Object} notification - Notification payload
 */
export const sendRealTimeNotification = (userId, notification) => {
  if (io && userId) {
    // We emit to the user's specific room
    io.to(userId.toString()).emit('notification', notification);
    logger.info(`Real-time notification sent to user ${userId}`);
  }
};

/**
 * Broadcast event to all connected clients
 * @param {String} event - Event name
 * @param {Object} data - Event payload
 */
export const broadcastEvent = (event, data) => {
  if (io) {
    io.emit(event, data);
    logger.info(`Broadcasted event: ${event}`);
  }
};

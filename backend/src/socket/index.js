import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';
import { hashToken } from '../utils.js';

let io;
export function initSocket(server) {
  io = new Server(server, { cors: { origin: process.env.CLIENT_URL, credentials: true } });
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) } });
      if (!session || session.expiresAt < new Date() || session.userId !== payload.sub) return next(new Error('Session expired'));
      socket.userId = session.userId;
      socket.sessionId = session.id;
      next();
    } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', socket => socket.join(`user:${socket.userId}`));
  return io;
}
export function notifySessionReplaced(userId, newSessionId) {
  io?.to(`user:${userId}`).except(newSessionId).emit('session:replaced');
}

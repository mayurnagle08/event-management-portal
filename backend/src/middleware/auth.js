import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';
import { hashToken } from '../utils.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ message: 'Authentication required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { select: { id: true, username: true, email: true, role: true } } }
    });
    if (!session || session.expiresAt < new Date() || session.userId !== payload.sub) {
      return res.status(401).json({ message: 'Session expired or replaced. Please log in again.' });
    }
    req.user = session.user;
    req.sessionId = session.id;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

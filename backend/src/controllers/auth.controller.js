import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';
import { hashToken, asyncHandler } from '../utils.js';
import { loginSchema } from '../validators/schemas.js';
import { notifySessionReplaced } from '../socket/index.js';

export const login = asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { username: input.username } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '12h' });
  const session = await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: user.id, userAgent: req.get('user-agent'), expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000) }
  });
  // New login invalidates all previous sessions. Notify old browser sockets.
  await prisma.session.deleteMany({ where: { userId: user.id, id: { not: session.id } } });
  notifySessionReplaced(user.id, session.id);
  res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
});
export const me = asyncHandler(async (req, res) => res.json({ user: req.user }));
export const logout = asyncHandler(async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  res.json({ message: 'Logged out' });
});

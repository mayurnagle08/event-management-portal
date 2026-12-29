import path from 'node:path';
import fs from 'node:fs/promises';
import { prisma } from '../db.js';
import { asyncHandler } from '../utils.js';
import { eventSchema } from '../validators/schemas.js';

const include = { category: true, createdBy: { select: { id: true, username: true, email: true } }, media: true };
export const listPublic = asyncHandler(async (req, res) => {
  const tz = req.query.timeZone || 'UTC';
  try { Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { return res.status(400).json({ message: 'Invalid IANA time zone' }); }
  const events = await prisma.event.findMany({
    where: { deletedAt: null, publishAt: { lte: new Date() } },
    include: { category: true, media: true }, orderBy: { publishAt: 'desc' }
  });
  res.json({ timeZone: tz, events });
});
export const adminList = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const where = { deletedAt: null };
  if (status === 'published') where.publishAt = { lte: new Date() };
  if (status === 'waiting') where.publishAt = { gt: new Date() };
  if (status === 'trash') delete where.deletedAt;
  const events = await prisma.event.findMany({
    where: status === 'trash' ? { deletedAt: { not: null } } : where,
    include, orderBy: { createdAt: 'desc' }
  });
  res.json(events.map(e => ({ ...e, status: e.publishAt <= new Date() ? 'PUBLISHED' : 'WAITING' })));
});
export const createEvent = asyncHandler(async (req, res) => {
  const input = eventSchema.parse({ ...req.body, publishAt: req.body.publishAt });
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) return res.status(400).json({ message: 'Category not found' });
  const files = req.files || [];
  const event = await prisma.event.create({
    data: {
      title: input.title, description: input.description,
      categoryId: input.categoryId, publishAt: new Date(input.publishAt), createdById: req.user.id,
      media: { create: files.map(f => ({ url: `/uploads/${f.filename}`, filename: f.originalname, mimeType: f.mimetype, size: f.size })) }
    }, include
  });
  res.status(201).json(event);
});
export const updateEvent = asyncHandler(async (req, res) => {
  const input = eventSchema.partial().parse(req.body);
  if (input.categoryId && !(await prisma.category.findUnique({ where: { id: input.categoryId } }))) return res.status(400).json({ message: 'Category not found' });
  const data = { ...input };
  if (input.publishAt) data.publishAt = new Date(input.publishAt);
  const event = await prisma.event.update({ where: { id: req.params.id }, data, include });
  res.json(event);
});
export const deleteEvent = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true';
  const event = await prisma.event.findUnique({ where: { id: req.params.id }, include: { media: true } });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  if (permanent) {
    await prisma.event.delete({ where: { id: event.id } });
    await Promise.all(event.media.map(m => fs.unlink(path.join(process.cwd(), m.url.replace(/^\//, ''))).catch(() => {})));
  } else {
    await prisma.event.update({ where: { id: event.id }, data: { deletedAt: new Date() } });
  }
  res.json({ message: permanent ? 'Permanently deleted' : 'Moved to trash' });
});
export const restoreEvent = asyncHandler(async (req, res) => {
  const event = await prisma.event.update({ where: { id: req.params.id }, data: { deletedAt: null }, include });
  res.json(event);
});

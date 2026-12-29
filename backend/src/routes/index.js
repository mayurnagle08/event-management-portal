import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { login, me, logout } from '../controllers/auth.controller.js';
import { listPublic, adminList, createEvent, updateEvent, deleteEvent, restoreEvent } from '../controllers/events.controller.js';
import { listCategories, createCategory, deleteCategory } from '../controllers/categories.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { message: 'Too many login attempts. Try again later.' } });
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(process.cwd(), 'uploads')),
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024, files: 10 }, fileFilter: (req, file, cb) => cb(null, ['image/jpeg','image/png','image/webp','image/gif'].includes(file.mimetype)) });

router.post('/auth/login', loginLimit, login);
router.get('/events', listPublic);
router.use(requireAuth);
router.get('/auth/me', me);
router.post('/auth/logout', logout);
router.get('/admin/events', adminList);
router.post('/events', upload.array('photos', 10), createEvent);
router.patch('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);
router.post('/events/:id/restore', restoreEvent);
router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.delete('/categories/:id', deleteCategory);
export default router;

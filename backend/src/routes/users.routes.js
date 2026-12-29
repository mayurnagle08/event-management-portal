import { Router } from 'express';
import { createUser, getUsers } from '../controllers/users.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', getUsers);
router.post('/', createUser);

export default router;
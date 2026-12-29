import { z } from 'zod';
export const loginSchema = z.object({
  username: z.string().trim().min(3).max(50),
  password: z.string().min(8).max(100)
});
export const eventSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().max(5000).optional().default(''),
  categoryId: z.string().uuid(),
  publishAt: z.string().datetime({ offset: true })
});
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  parentId: z.string().uuid().nullable().optional()
});

export const createUserSchema = z.object({
    username: z.string().trim().min(3).max(50),
    email: z.string().email(),
    password: z.string().min(8).max(100)
});
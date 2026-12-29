import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { asyncHandler } from '../utils.js';
import { createUserSchema } from '../validators/schemas.js';

export const createUser = asyncHandler(async (req, res) => {

    const input = createUserSchema.parse(req.body);

    const existingUser = await prisma.user.findFirst({
        where: {
            OR: [
                { username: input.username },
                { email: input.email }
            ]
        }
    });

    if (existingUser) {
        return res.status(409).json({
            message: 'Username or email already exists'
        });
    }

    const passwordHash = await bcrypt.hash(
        input.password,
        12
    );

    const user = await prisma.user.create({
        data: {
            username: input.username,
            email: input.email,
            passwordHash,
            role: 'ADMIN'
        },
        select: {
            id: true,
            username: true,
            email: true,
            role: true,
            createdAt: true
        }
    });

    res.status(201).json({
        message: 'Admin user created successfully',
        user
    });
});

export const getUsers = asyncHandler(async (req, res) => {

    const users = await prisma.user.findMany({
        select: {
            id: true,
            username: true,
            email: true,
            role: true,
            createdAt: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    res.json(users);
});
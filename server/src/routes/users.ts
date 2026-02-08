import express from 'express';
import prisma from '../utils/db.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// Get all users (Admin only)
router.get('/', authenticateToken, isAdmin, async (req, res) => {
    const users = await prisma.user.findMany({
        select: { id: true, username: true, role: true, createdAt: true },
    });
    res.json(users);
});

// Create user (Admin only)
router.post('/', authenticateToken, isAdmin, async (req, res) => {
    const { username, password, role } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { username, password: hashedPassword, role },
        });
        res.json({ id: user.id, username: user.username, role: user.role });
    } catch (e) {
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// Update user (Admin only)
router.patch('/:id', authenticateToken, isAdmin, async (req, res) => {
    const { role, password } = req.body;
    const userId = req.params.id as string;

    try {
        const updateData: any = {};
        if (role) updateData.role = role;
        if (password) {
            updateData.password = await bcrypt.hash(password, 10);
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'No update data provided' });
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: updateData,
        });

        res.json({ id: user.id, username: user.username, role: user.role });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to update user', details: e.message });
    }
});

export default router;

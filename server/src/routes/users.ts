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

// Delete user (Admin only)
router.delete('/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        await prisma.user.delete({ where: { id: req.params.id as string } });
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

export default router;

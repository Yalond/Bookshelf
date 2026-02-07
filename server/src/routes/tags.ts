import express from 'express';
import prisma from '../utils/db.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get user's tags
router.get('/', authenticateToken, async (req: any, res) => {
    const tags = await prisma.tag.findMany({
        where: { userId: req.user.id }
    });
    res.json(tags);
});

// Create tag (User specific)
router.post('/', authenticateToken, async (req: any, res) => {
    const { name } = req.body;
    try {
        const tag = await prisma.tag.create({
            data: {
                name,
                userId: req.user.id
            }
        });
        res.json(tag);
    } catch (e: any) {
        // Check for unique constraint violation
        if (e.code === 'P2002') {
            // Tag likely exists for this user, try to find it
            const existing = await prisma.tag.findFirst({
                where: { name, userId: req.user.id }
            });
            if (existing) return res.json(existing);
        }
        res.status(500).json({ error: 'Failed to create tag' });
    }
});

// Add tag to book (User specific)
router.post('/book/:bookId', authenticateToken, async (req: any, res) => {
    const { tagId } = req.body;
    try {
        // Verify tag belongs to user
        const tag = await prisma.tag.findFirst({
            where: { id: tagId, userId: req.user.id }
        });

        if (!tag) return res.status(403).json({ error: 'Tag not found or access denied' });

        const book = await prisma.book.update({
            where: { id: req.params.bookId },
            data: { tags: { connect: { id: tagId } } },
            include: {
                tags: {
                    where: { userId: req.user.id }
                }
            },
        });
        res.json(book);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to add tag to book' });
    }
});

// Remove tag from book
router.delete('/book/:bookId/:tagId', authenticateToken, async (req: any, res) => {
    const { bookId, tagId } = req.params;
    try {
        // Verify tag belongs to user
        const tag = await prisma.tag.findFirst({
            where: { id: tagId, userId: req.user.id }
        });
        if (!tag) return res.status(403).json({ error: 'Access denied' });

        const book = await prisma.book.update({
            where: { id: bookId },
            data: { tags: { disconnect: { id: tagId } } },
            include: {
                tags: {
                    where: { userId: req.user.id }
                }
            }
        });
        res.json(book);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to remove tag from book' });
    }
});

// Delete tag (User specific)
router.delete('/:id', authenticateToken, async (req: any, res) => {
    try {
        await prisma.tag.deleteMany({
            where: {
                id: req.params.id,
                userId: req.user.id
            }
        });
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to delete tag' });
    }
});

export default router;

import express from 'express';
import prisma from '../utils/db.js';
import { authenticateToken } from '../middleware/auth.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Get all books
router.get('/', authenticateToken, async (req, res) => {
    const books = await prisma.book.findMany({
        include: {
            tags: {
                where: { userId: (req as any).user.id }
            }
        },
        orderBy: { addedAt: 'desc' },
    });
    res.json(books);
});

// Get book details
router.get('/:id', authenticateToken, async (req, res) => {
    const book = await prisma.book.findUnique({
        where: { id: req.params.id as string },
        include: {
            tags: {
                where: { userId: (req as any).user.id }
            }
        },
    });
    if (!book) return res.status(404).json({ error: 'Book not found' });
    res.json(book);
});

// Stream book content
router.get('/:id/content', authenticateToken, async (req, res) => {
    const book = await prisma.book.findUnique({
        where: { id: req.params.id as string },
    });
    if (!book) return res.status(404).json({ error: 'Book not found' });

    const libraryPath = process.env.LIBRARY_PATH || './books';
    const filePath = path.join(libraryPath, book.path);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'File not found' });
    }

    if (path.extname(filePath).toLowerCase() === '.epub') {
        res.setHeader('Content-Type', 'application/epub+zip');
    }
    res.sendFile(path.resolve(filePath));
});

// Get book cover
router.get('/:id/cover', authenticateToken, async (req, res) => {
    const book = await prisma.book.findUnique({
        where: { id: req.params.id as string },
    });
    if (!book || !book.coverPath) return res.status(404).send('Cover not found');

    const coversDir = path.join(process.cwd(), 'covers');
    const coverPath = path.join(coversDir, book.coverPath);

    if (!fs.existsSync(coverPath)) {
        return res.status(404).send('Cover file not found');
    }

    res.sendFile(coverPath);
});

// Update progress
router.post('/:id/progress', authenticateToken, async (req: any, res) => {
    const { progress } = req.body;
    const userId = req.user.id;
    const bookId = req.params.id;

    try {
        await prisma.userBookProgress.upsert({
            where: {
                userId_bookId: { userId, bookId }
            },
            update: {
                progress: JSON.stringify(progress),
                lastRead: new Date()
            },
            create: {
                userId,
                bookId,
                progress: JSON.stringify(progress)
            }
        });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Failed to save progress' });
    }
});

// Get progress
router.get('/:id/progress', authenticateToken, async (req: any, res) => {
    const userId = req.user.id;
    const bookId = req.params.id;

    const progress = await prisma.userBookProgress.findUnique({
        where: { userId_bookId: { userId, bookId } }
    });

    res.json(progress);
});

export default router;

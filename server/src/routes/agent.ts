import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/db.js';
import { authenticateToken, isAdmin } from '../middleware/auth.js';
import { scanFile, removeFile } from '../utils/scanner.js';
import path from 'path';
import fs from 'fs';
import multer from 'multer';

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const libraryPath = process.env.LIBRARY_PATH || './books';
        if (!fs.existsSync(libraryPath)) {
            fs.mkdirSync(libraryPath, { recursive: true });
        }
        cb(null, libraryPath);
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.epub', '.pdf'].includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only .epub and .pdf files are supported'));
        }
    }
});

const router = express.Router();

// API Description endpoint - explains how to use the API
router.get('/schema', (req, res) => {
    const schema = {
        name: "Book Library Agent API",
        version: "1.0.0",
        description: "API for agentic LLMs to manage a self-hosted ebook library. All endpoints except /schema require authentication via Bearer token.",
        authentication: {
            method: "Bearer Token",
            header: "Authorization: Bearer <token>",
            obtain: "POST /api/auth/login with { username, password } to receive a token"
        },
        endpoints: [
            {
                method: "GET",
                path: "/api/agent/schema",
                description: "Returns this API schema description",
                authentication: false
            },
            {
                method: "GET",
                path: "/api/agent/books",
                description: "List all books in the library",
                authentication: true,
                response: "Array of book objects with id, title, author, format, coverPath, tags"
            },
            {
                method: "GET",
                path: "/api/agent/books/:id",
                description: "Get a single book by ID with its tags",
                authentication: true,
                parameters: { id: "Book UUID" },
                response: "Book object with id, title, author, format, coverPath, tags"
            },
            {
                method: "DELETE",
                path: "/api/agent/books/:id",
                description: "Delete a book by ID. Admin only.",
                authentication: true,
                adminOnly: true,
                parameters: { id: "Book UUID" }
            },
            {
                method: "POST",
                path: "/api/agent/books",
                description: "Add a new book by uploading a file. Admin only.",
                authentication: true,
                adminOnly: true,
                contentType: "multipart/form-data",
                formField: "file",
                acceptedFormats: [".epub", ".pdf"],
                instructions: "Send a POST request with Content-Type: multipart/form-data. Include the file in a form field named 'file'. The original filename will be preserved.",
                curlExample: "curl -X POST '/api/agent/books' -H 'Authorization: Bearer <token>' -F 'file=@/path/to/book.epub'",
                response: "{ success: true, book: { id, title, author, format, ... } }"
            },
            {
                method: "POST",
                path: "/api/agent/books/scan",
                description: "Trigger a scan of a specific file path to add it to the library. Admin only.",
                authentication: true,
                adminOnly: true,
                body: { filePath: "Absolute path to the ebook file within the library directory" }
            },
            {
                method: "POST",
                path: "/api/agent/tags",
                description: "Create a new tag for the authenticated user",
                authentication: true,
                body: { name: "Tag name" },
                response: "Created tag object"
            },
            {
                method: "POST",
                path: "/api/agent/books/:bookId/tags",
                description: "Add a tag to a book for the authenticated user",
                authentication: true,
                parameters: { bookId: "Book UUID" },
                body: { tagName: "Name of tag to add (will be created if it doesn't exist)" }
            },
            {
                method: "DELETE",
                path: "/api/agent/books/:bookId/tags/:tagId",
                description: "Remove a tag from a book",
                authentication: true,
                parameters: { bookId: "Book UUID", tagId: "Tag UUID" }
            },
            {
                method: "POST",
                path: "/api/agent/users",
                description: "Create a new user account. Admin only.",
                authentication: true,
                adminOnly: true,
                body: { username: "string", password: "string", role: "USER or ADMIN (optional, defaults to USER)" }
            },
            {
                method: "GET",
                path: "/api/agent/users",
                description: "List all users. Admin only.",
                authentication: true,
                adminOnly: true
            },
            {
                method: "DELETE",
                path: "/api/agent/users/:id",
                description: "Delete a user by ID. Admin only.",
                authentication: true,
                adminOnly: true,
                parameters: { id: "User UUID" }
            },
            {
                method: "PATCH",
                path: "/api/agent/users/:id",
                description: "Update user role or password. Admin only.",
                authentication: true,
                adminOnly: true,
                parameters: { id: "User UUID" },
                body: { role: "USER or ADMIN (optional)", password: "new password (optional)" }
            }
        ],
        examples: {
            login: {
                request: "POST /api/auth/login",
                contentType: "application/json",
                body: { username: "admin", password: "admin" },
                response: { token: "eyJ...", user: { id: "...", username: "admin", role: "ADMIN" } }
            },
            listBooks: {
                request: "GET /api/agent/books",
                headers: { Authorization: "Bearer eyJ..." }
            },
            uploadBook: {
                request: "POST /api/agent/books",
                contentType: "multipart/form-data",
                headers: { Authorization: "Bearer eyJ..." },
                formData: { file: "<binary file data>" },
                note: "Use form field 'file' to send the ebook. Accepted formats: .epub, .pdf",
                curlExample: "curl -X POST 'http://host:3001/api/agent/books' -H 'Authorization: Bearer TOKEN' -F 'file=@mybook.epub'"
            },
            addTagToBook: {
                request: "POST /api/agent/books/{bookId}/tags",
                contentType: "application/json",
                headers: { Authorization: "Bearer eyJ..." },
                body: { tagName: "favorites" }
            },
            updateUser: {
                request: "PATCH /api/agent/users/{userId}",
                headers: { Authorization: "Bearer eyJ..." },
                body: { role: "ADMIN", password: "new-secure-password" }
            }
        }
    };
    res.json(schema);
});

// List all books
router.get('/books', authenticateToken, async (req: any, res) => {
    try {
        const books = await prisma.book.findMany({
            include: {
                tags: {
                    where: { userId: req.user.id }
                }
            },
            orderBy: { addedAt: 'desc' }
        });
        res.json(books);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to fetch books', details: e.message });
    }
});

// Get a single book by ID
router.get('/books/:id', authenticateToken, async (req: any, res) => {
    try {
        const book = await prisma.book.findUnique({
            where: { id: req.params.id as string },
            include: {
                tags: {
                    where: { userId: req.user.id }
                }
            }
        });
        if (!book) {
            return res.status(404).json({ error: 'Book not found' });
        }
        res.json(book);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to fetch book', details: e.message });
    }
});

// Delete a book (Admin only)
router.delete('/books/:id', authenticateToken, isAdmin, async (req: any, res) => {
    try {
        const book = await prisma.book.findUnique({ where: { id: req.params.id as string } });
        if (!book) {
            return res.status(404).json({ error: 'Book not found' });
        }

        // Delete from database
        await prisma.book.delete({ where: { id: req.params.id as string } });

        // Optionally delete cover file
        if (book.coverPath) {
            const coverPath = path.join(process.cwd(), 'covers', book.coverPath);
            if (fs.existsSync(coverPath)) {
                fs.unlinkSync(coverPath);
            }
        }

        res.json({ success: true, message: `Book "${book.title}" deleted` });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to delete book', details: e.message });
    }
});

// Trigger scan of a file (Admin only)
router.post('/books/scan', authenticateToken, isAdmin, async (req: any, res) => {
    const { filePath } = req.body;
    if (!filePath) {
        return res.status(400).json({ error: 'filePath is required' });
    }

    const libraryPath = process.env.LIBRARY_PATH || './books';
    const absolutePath = path.isAbsolute(filePath) ? filePath : path.join(libraryPath, filePath);

    if (!fs.existsSync(absolutePath)) {
        return res.status(404).json({ error: 'File not found', path: absolutePath });
    }

    try {
        await scanFile(absolutePath);
        res.json({ success: true, message: `Scanned: ${absolutePath}` });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to scan file', details: e.message });
    }
});

// Add a book by uploading a file (Admin only)
router.post('/books', authenticateToken, isAdmin, upload.single('file'), async (req: any, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded. Send file as multipart/form-data with field name "file"' });
    }

    const filePath = req.file.path;
    const libraryPath = process.env.LIBRARY_PATH || './books';

    try {
        // Scan the file to add it to the database
        await scanFile(filePath);

        // Fetch the created book
        const relativePath = path.relative(libraryPath, filePath);
        const book = await prisma.book.findUnique({ where: { path: relativePath } });

        res.json({ success: true, book });
    } catch (e: any) {
        // Clean up uploaded file on error
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        res.status(500).json({ error: 'Failed to add book', details: e.message });
    }
});

// Create a tag
router.post('/tags', authenticateToken, async (req: any, res) => {
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ error: 'name is required' });
    }

    try {
        const tag = await prisma.tag.upsert({
            where: { name_userId: { name, userId: req.user.id } },
            update: {},
            create: { name, userId: req.user.id }
        });
        res.json(tag);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to create tag', details: e.message });
    }
});

// Add tag to book
router.post('/books/:bookId/tags', authenticateToken, async (req: any, res) => {
    const { tagName } = req.body;
    const bookId = req.params.bookId as string;

    if (!tagName) {
        return res.status(400).json({ error: 'tagName is required' });
    }

    try {
        // Find or create tag
        let tag = await prisma.tag.findFirst({
            where: { name: tagName, userId: req.user.id }
        });

        if (!tag) {
            tag = await prisma.tag.create({
                data: { name: tagName, userId: req.user.id }
            });
        }

        // Add tag to book
        const book = await prisma.book.update({
            where: { id: bookId },
            data: { tags: { connect: { id: tag.id } } },
            include: { tags: { where: { userId: req.user.id } } }
        });

        res.json({ success: true, book });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to add tag to book', details: e.message });
    }
});

// Remove tag from book
router.delete('/books/:bookId/tags/:tagId', authenticateToken, async (req: any, res) => {
    const bookId = req.params.bookId as string;
    const tagId = req.params.tagId as string;

    try {
        // Verify tag belongs to user
        const tag = await prisma.tag.findFirst({
            where: { id: tagId, userId: req.user.id }
        });

        if (!tag) {
            return res.status(403).json({ error: 'Tag not found or access denied' });
        }

        const book = await prisma.book.update({
            where: { id: bookId },
            data: { tags: { disconnect: { id: tagId } } },
            include: { tags: { where: { userId: req.user.id } } }
        });

        res.json({ success: true, book });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to remove tag', details: e.message });
    }
});

// Create user (Admin only)
router.post('/users', authenticateToken, isAdmin, async (req: any, res) => {
    const { username, password, role = 'USER' } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'username and password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { username, password: hashedPassword, role }
        });
        res.json({ id: user.id, username: user.username, role: user.role });
    } catch (e: any) {
        if (e.code === 'P2002') {
            return res.status(409).json({ error: 'Username already exists' });
        }
        res.status(500).json({ error: 'Failed to create user', details: e.message });
    }
});

// List users (Admin only)
router.get('/users', authenticateToken, isAdmin, async (req: any, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, username: true, role: true, createdAt: true }
        });
        res.json(users);
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to fetch users', details: e.message });
    }
});

// Delete user (Admin only)
router.delete('/users/:id', authenticateToken, isAdmin, async (req: any, res) => {
    try {
        const userId = req.params.id as string;

        // Prevent self-deletion
        if (userId === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete yourself' });
        }

        await prisma.user.delete({ where: { id: userId } });
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: 'Failed to delete user', details: e.message });
    }
});

// Update user (Admin only)
router.patch('/users/:id', authenticateToken, isAdmin, async (req: any, res) => {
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

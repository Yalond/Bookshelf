import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import userRoutes from './routes/users.js';
import tagRoutes from './routes/tags.js';
import agentRoutes from './routes/agent.js';
import { initializeScanner } from './utils/scanner.js';


const BOOKS_DIR = process.env.BOOKS_DIR || './library';
const COVERS_DIR = process.env.COVERS_DIR || './covers';
const DATA_DIR = process.env.DATA_DIR || './data';

function ensureDirectoryExists(dir: string) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir);
    }
}

[BOOKS_DIR, COVERS_DIR, DATA_DIR].forEach(ensureDirectoryExists);

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/agent', agentRoutes);

initializeScanner();

// Check if we are in production and serve static client files
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from the REACT app
app.use(express.static(path.join(__dirname, '../../client/dist')));

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get(/(.*)/, (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

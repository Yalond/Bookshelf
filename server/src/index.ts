import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import userRoutes from './routes/users.js';
import tagRoutes from './routes/tags.js';
import { initializeScanner } from './utils/scanner.js';

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tags', tagRoutes);

initializeScanner();

app.get('/', (req, res) => {
    res.send('Ebook Library API');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

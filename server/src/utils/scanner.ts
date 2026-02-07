import fs from 'fs';
import path from 'path';
import chokidar from 'chokidar';
import prisma from './db.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
// @ts-ignore
const { EPub } = require('epub2');
// @ts-ignore
const pdf = require('pdf-parse');

const SUPPORTED_EXTENSIONS = ['.epub', '.pdf'];

export const scanFile = async (filePath: string) => {
    const ext = path.extname(filePath).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.includes(ext)) return;

    console.log(`Scanning: ${filePath}`);
    const relativePath = path.relative(process.env.LIBRARY_PATH || './books', filePath);

    // Check if already exists
    const existing = await prisma.book.findUnique({ where: { path: relativePath } });
    if (existing) return;

    let title = path.basename(filePath, ext);
    let author = 'Unknown';
    let coverPath = null;
    let format = ext === '.epub' ? 'EPUB' : 'PDF';

    try {
        if (ext === '.epub') {
            const epub = await EPub.createAsync(filePath);
            title = epub.metadata.title || title;
            author = epub.metadata.creator || author;

            // Extract cover
            if (epub.metadata.cover) {
                const coverId = epub.metadata.cover;
                const coverBuffer = await new Promise<Buffer>((resolve, reject) => {
                    epub.getImage(coverId, (err: any, data: Buffer, mimeType: string) => {
                        if (err) reject(err);
                        else resolve(data);
                    });
                });

                if (coverBuffer) {
                    const coverFilename = `${path.basename(filePath, ext)}.jpg`; // Assuming JPG for simplicity, or detect from mime
                    const coversDir = path.join(process.cwd(), 'covers');
                    if (!fs.existsSync(coversDir)) fs.mkdirSync(coversDir);

                    const coverDest = path.join(coversDir, coverFilename);
                    fs.writeFileSync(coverDest, coverBuffer);
                    coverPath = coverFilename; // Store just the filename
                }
            }
        } else if (ext === '.pdf') {
            const dataBuffer = fs.readFileSync(filePath);
            // @ts-ignore
            const data = await pdf(dataBuffer);
            if (data.info) {
                title = data.info.Title || title;
                author = data.info.Author || author;
            }
        }

        await prisma.book.create({
            data: {
                title,
                author,
                path: relativePath,
                format,
                coverPath,
            },
        });
        console.log(`Added: ${title}`);
    } catch (err: any) {
        if (err?.message?.includes('Invalid PDF structure')) {
            console.warn(`Skipped invalid PDF: ${filePath} (${err.message})`);
            return;
        }

        console.error(`Failed to parse ${filePath}:`, err);
        if (ext === '.epub') {
            console.error('EPUB Error details:', err);
        }
    }
};

export const removeFile = async (filePath: string) => {
    const relativePath = path.relative(process.env.LIBRARY_PATH || './books', filePath);
    await prisma.book.delete({ where: { path: relativePath } }).catch(() => { });
    console.log(`Removed: ${relativePath}`);
};

export const initializeScanner = () => {
    const libraryPath = process.env.LIBRARY_PATH || './books';
    if (!fs.existsSync(libraryPath)) {
        fs.mkdirSync(libraryPath, { recursive: true });
    }

    const watcher = chokidar.watch(libraryPath, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true,
        usePolling: true,
        interval: 2000,
        binaryInterval: 2000,
    });

    watcher
        .on('add', scanFile)
        .on('unlink', removeFile);

    console.log(`Watching ${libraryPath} for changes...`);
};

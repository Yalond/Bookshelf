import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load env vars
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LIBRARY_PATH = process.env.LIBRARY_PATH || path.join(__dirname, 'books');

if (!fs.existsSync(LIBRARY_PATH)) {
    fs.mkdirSync(LIBRARY_PATH, { recursive: true });
}

const books = [
    // EPUBs (Project Gutenberg)
    { url: 'https://www.gutenberg.org/ebooks/1342.epub.images', filename: 'Pride_and_Prejudice.epub' },
    { url: 'https://www.gutenberg.org/ebooks/84.epub.images', filename: 'Frankenstein.epub' },
    { url: 'https://www.gutenberg.org/ebooks/11.epub.images', filename: 'Alice_in_Wonderland.epub' },
    { url: 'https://www.gutenberg.org/ebooks/1661.epub.images', filename: 'Sherlock_Holmes.epub' },
    { url: 'https://www.gutenberg.org/ebooks/2701.epub.images', filename: 'Moby_Dick.epub' },
    // PDFs (Open Source / Free)
    { url: 'https://github.com/progit/progit2/releases/download/2.1.431/progit.pdf', filename: 'Pro_Git.pdf' },
    { url: 'https://greenteapress.com/thinkpython2/thinkpython2.pdf', filename: 'Think_Python.pdf' },
    { url: 'http://www.free-culture.cc/freeculture.pdf', filename: 'Free_Culture.pdf' },
    { url: 'https://tldp.org/LDP/Bash-Beginners-Guide/Bash-Beginners-Guide.pdf', filename: 'Bash_Guide.pdf' },
    { url: 'https://tldp.org/LDP/lkmpg/2.6/lkmpg.pdf', filename: 'Linux_Kernel_Module_Guide.pdf' },
];

async function downloadFile(url: string, filename: string) {
    const filePath = path.join(LIBRARY_PATH, filename);
    if (fs.existsSync(filePath)) {
        console.log(`Skipping ${filename} (already exists)`);
        return;
    }

    console.log(`Downloading ${filename}...`);
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.statusText}`);

        const buffer = await res.arrayBuffer();
        fs.writeFileSync(filePath, Buffer.from(buffer));
        console.log(`Downloaded ${filename}`);
    } catch (err) {
        console.error(`Error downloading ${filename}:`, err);
    }
}

async function main() {
    console.log(`Downloading books to ${LIBRARY_PATH}...`);
    for (const book of books) {
        await downloadFile(book.url, book.filename);
    }
    console.log('Done!');
}

main();

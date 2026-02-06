import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkCovers() {
    const books = await prisma.book.findMany();
    console.log(`Found ${books.length} books.`);
    books.forEach(b => {
        console.log(`Book: ${b.title}, Cover: ${b.coverPath}`);
    });
}

checkCovers()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });

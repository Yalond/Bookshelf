const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function verify() {
    const user = await prisma.user.findUnique({ where: { username: 'admin' } });
    if (!user) {
        console.log('User admin not found');
        return;
    }
    console.log('User found:', user);
    const valid = await bcrypt.compare('admin', user.password);
    console.log('Password valid:', valid);
}

verify()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });

import { createRequire } from 'module';
const require = createRequire(import.meta.url);

try {
    const EPub = require('epub2');
    console.log('EPub loaded:', EPub);
    console.log('EPub type:', typeof EPub);
} catch (e) {
    console.error('Failed to load epub2:', e);
}

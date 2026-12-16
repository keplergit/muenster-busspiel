import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

fs.copyFileSync('index.html', path.join(dist, 'index.html'));
fs.cpSync('src', path.join(dist, 'src'), { recursive: true });
fs.cpSync('public', path.join(dist, 'public'), { recursive: true });

console.log('Static build ready in dist/');

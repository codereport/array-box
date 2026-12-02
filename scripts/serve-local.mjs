import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 8000);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

createServer(async (req, res) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cache-Control', 'no-store');
    try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        if (pathname === '/config.local.js') {
            res.writeHead(200, { 'Content-Type': 'text/javascript' });
            res.end('ArrayBoxConfig.BACKEND_URL = null;');
            return;
        }
        // Serve TinyAPL's pinned dependency locally so the preview works offline.
        if (pathname === '/wasm/tinyapl/tinyapl.js') {
            const { readFile } = await import('node:fs/promises');
            const code = await readFile(resolve(root, '.' + pathname), 'utf8');
            res.writeHead(200, { 'Content-Type': 'text/javascript' });
            res.end(code.replace('https://unpkg.com/@bjorn3/browser_wasi_shim@0.4.1/dist/index.js',
                '/node_modules/@bjorn3/browser_wasi_shim/dist/index.js'));
            return;
        }
        const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
        if (!file.startsWith(root + sep) || pathname.split('/').some(part => part.startsWith('.'))) {
            res.writeHead(404).end();
            return;
        }
        if (!(await stat(file)).isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
        createReadStream(file).pipe(res);
    } catch {
        res.writeHead(404).end();
    }
}).listen(port, '127.0.0.1', () => {
    console.log(`Array Box local preview: http://localhost:${port}/?aoc=1&lang=bqn`);
    console.log('APL uses the separate local backend on port 8081.');
});

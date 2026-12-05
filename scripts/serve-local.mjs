import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

export function startLocalServer({ port = Number(process.env.PORT || 8000), isolation = process.env.ISOLATION !== '0' } = {}) {
    return createServer(async (req, res) => {
        // Exercise the service-worker fallback used on static hosts with ISOLATION=0.
        if (isolation) {
            res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
            res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
        }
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
            const info = await stat(file);
            if (!info.isFile()) { res.writeHead(404).end(); return; }
            const image = /\/wasm\/apl\/disk\/([a-f0-9]{16})\//.exec(pathname);
            const etag = `"${image?.[1] || `${info.size}-${info.mtimeMs}`}"`;
            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('ETag', etag);
            res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
            const range = req.headers.range && (!req.headers['if-range'] || req.headers['if-range'] === etag)
                ? /^bytes=(\d+)-(\d*)$/.exec(req.headers.range) : null;
            const start = range ? Number(range[1]) : 0;
            const end = range?.[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
            if (range && (start > end || start >= info.size)) {
                res.writeHead(416, { 'Content-Range': `bytes */${info.size}` }).end();
                return;
            }
            res.setHeader('Content-Length', Math.max(0, end - start + 1));
            if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${info.size}`);
            res.writeHead(range ? 206 : 200);
            if (req.method === 'HEAD' || !info.size) { res.end(); return; }
            const stream = createReadStream(file, { start, end });
            res.on('close', () => stream.destroy());
            stream.pipe(res);
        } catch {
            res.writeHead(404).end();
        }
    }).listen(port, '127.0.0.1');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    const server = startLocalServer();
    server.on('listening', () => {
        console.log(`Array Box local preview: http://localhost:${server.address().port}/?aoc=1&lang=bqn`);
        console.log('APL runs in the browser. Run npm run setup:apl once to prepare its files.');
    });
}

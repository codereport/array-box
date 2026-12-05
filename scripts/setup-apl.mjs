// Prepare a self-hosted, pinned Dyalog runtime. No interpreter build or local
// Dyalog installation is required. The disk/snapshot set must be updated together.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));
const target = join(root, 'wasm/apl');
const lock = JSON.parse(await readFile(new URL('./apl-runtime-lock.json', import.meta.url), 'utf8'));
const sdk = join(root, 'node_modules/unkernel');
const pkg = JSON.parse(await readFile(join(sdk, 'package.json'), 'utf8'));
if (pkg.version !== lock.unkernel) throw new Error('The unkernel version does not match apl-runtime-lock.json');

async function digest(path) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    return hash.digest('hex');
}

for (const file of lock.files) {
    const path = join(target, file.path);
    if (await digest(path).catch(() => '') === file.sha256) continue;
    console.log(`Downloading ${file.path} (${(file.size / 2 ** 20).toFixed(1)} MiB)`);
    const response = await fetch(file.url, { signal: AbortSignal.timeout(180_000) });
    if (!response.ok) throw new Error(`${file.url}: HTTP ${response.status}`);
    await mkdir(dirname(path), { recursive: true });
    const partial = `${path}.partial`;
    try {
        await writeFile(partial, response.body);
        if (await digest(partial) !== file.sha256) throw new Error(`SHA-256 mismatch: ${file.path}`);
        await rename(partial, path);
    } finally {
        await rm(partial, { force: true });
    }
}

// Follow the SDK's browser imports, including lazy chunks, as ride-dyalog does.
const pending = ['web.mjs'];
const seen = new Set();
const imports = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g;
while (pending.length) {
    const name = pending.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    const source = await readFile(join(sdk, 'dist', name), 'utf8');
    const path = join(target, 'sdk', name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source);
    for (const [, relative] of source.matchAll(imports)) {
        pending.push(posix.normalize(posix.join(posix.dirname(name), relative)));
    }
}
const kernel = await readFile(join(sdk, 'dist/unkernel.wasm'));
const kernelPath = join(target, 'sdk/unkernel.wasm');
const kernelHash = createHash('sha256').update(kernel).digest('hex');
if (await digest(kernelPath).catch(() => '') !== kernelHash || !await stat(`${kernelPath}.br`).catch(() => null)) {
    await writeFile(kernelPath, kernel);
    await writeFile(`${kernelPath}.br`, brotliCompressSync(kernel));
}
await mkdir(join(target, 'brotli'), { recursive: true });
for (const name of ['brotli_dec_wasm.js', 'brotli_dec_wasm_bg.wasm']) {
    await copyFile(join(root, 'node_modules/brotli-dec-wasm/pkg', name), join(target, 'brotli', name));
}
for (const name of ['LICENSE', 'LICENSE-MIT', 'THIRD-PARTY.md']) {
    await copyFile(join(sdk, name), join(target, 'licences', `unkernel-${name}`));
}
await copyFile(join(root, 'node_modules/brotli-dec-wasm/LICENSE-MIT.txt'), join(target, 'licences/brotli.txt'));
await writeFile(join(target, 'licences/README.txt'),
    `Browser Dyalog runtime\n\nGuest image preparation source: ${lock.source}/tree/${lock.revision}\n` +
    `Unkernel SDK/kernel source: https://github.com/pithings/unkernel/tree/v${lock.unkernel}\n` +
    'The Dyalog interpreter is covered by dyalog.txt. The .NET runtime is covered\n' +
    'by dotnet.txt and dotnet-third-party-notices.txt. The unkernel SDK is MIT;\n' +
    'its kernel and bundled programs have the licences in unkernel-LICENSE and\n' +
    'unkernel-THIRD-PARTY.md. The Brotli decoder contains the MIT-licensed\n' +
    'brotli-decompressor (https://github.com/dropbox/rust-brotli-decompressor).\n');
await writeFile(join(target, 'manifest.json'), JSON.stringify(lock.manifest, null, 2) + '\n');
console.log('Browser Dyalog ready in wasm/apl/. Include this directory when publishing the site.');

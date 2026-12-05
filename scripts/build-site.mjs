// Stage only public website files, including the generated browser APL runtime.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of ['index.html', 'config.js', 'coi-serviceworker.js', '.nojekyll', 'CNAME', 'src', 'fonts', 'assets', 'wasm']) {
    await cp(new URL(name, root), new URL(name, dist), { recursive: true });
}
// Keep TinyAPL's existing WASI dependency on the same origin in the built site.
await cp(new URL('node_modules/@bjorn3/browser_wasi_shim/dist/', root), new URL('wasm/tinyapl/wasi/', dist), { recursive: true });
const tinyapl = new URL('wasm/tinyapl/tinyapl.js', dist);
await writeFile(tinyapl, (await readFile(tinyapl, 'utf8')).replace(
    'https://unpkg.com/@bjorn3/browser_wasi_shim@0.4.1/dist/index.js', './wasi/index.js'));
await writeFile(new URL('config.local.js', dist), '// This deployment uses config.js.\n');
console.log('Static website ready in dist/. Publish the entire directory, including .nojekyll.');

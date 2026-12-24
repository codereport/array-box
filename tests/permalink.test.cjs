const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
const STORAGE_KEY = 'arraybox.aoc.v1';
const TREE_CODE = '(+/÷≢)';
const TREE_OUTPUT = '┌─┼─┐\n/ ÷ ≢\n│\n+';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function startup(page, url) {
    const navigation = await page.goto(new URL(url, ORIGIN).href);
    if (!navigation) await page.reload(); // Hash-only navigation needs a fresh document to exercise startup.
    await page.locator('#languageButton.startup-spinning').waitFor();
    await page.keyboard.press('Space');
    await page.locator('#languageButton.startup-spinning').waitFor({ state: 'hidden' });
    await page.locator('#aocPanel').waitFor({ state: 'attached' });
}

async function openEditor(t, { url = '/?aoc=1&lang=apl', savedState, links = new Map(), injectedCode } = {}) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    t.after(() => page.close());
    await page.addInitScript(({ savedState, injectedCode, storageKey }) => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: async text => { window.copiedPermalink = text; } }, configurable: true,
        });
        if (savedState && !sessionStorage.getItem('permalink-test-seeded')) {
            localStorage.setItem(storageKey, JSON.stringify(savedState));
            sessionStorage.setItem('permalink-test-seeded', '1');
        }
        if (injectedCode) window.PERMALINK_CODE = injectedCode;
    }, { savedState, injectedCode, storageKey: STORAGE_KEY });
    const requests = [];
    let nextId = 1;
    await page.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        // Isolate permalink behavior from interpreter startup. Real browser APL
        // execution is covered in tests/browser/apl.test.cjs.
        if (url.origin === ORIGIN && url.pathname === '/src/apl-runner.js') {
            return route.fulfill({ contentType: 'text/javascript', body: `
                export function createAplRunner() {
                    return { eval: async (code, input) => {
                        window.aplEvaluation = { code, ...(input == null ? {} : { input }) };
                        return code === ${JSON.stringify(TREE_CODE)}
                        ? { success: true, output: ${JSON.stringify(TREE_OUTPUT)}, isAplFunction: true }
                        : { success: true, output: '3' };
                    } };
                }
            ` });
        }
        if (url.origin !== ORIGIN) {
            if (request.method() === 'POST') {
                const body = request.postDataJSON();
                requests.push({ path: url.pathname, body });
                if (url.pathname.endsWith('/p')) {
                    const id = `T${String(nextId++).padStart(3, '0')}`;
                    links.set(id, body);
                    return route.fulfill({ json: { success: true, id } });
                }

            }
            const match = url.pathname.match(/\/p\/([^/]+)$/);
            if (match) return route.fulfill({ status: links.has(match[1]) ? 200 : 404,
                json: links.has(match[1]) ? { success: true, ...links.get(match[1]) } : { success: false } });
            return route.fulfill({ json: { ok: true } });
        }
        if (url.pathname.startsWith('/wasm/') || url.pathname === '/src/nature-3d.js') return route.abort();
        await route.fulfill({ path: path.join(ROOT, url.pathname === '/' ? '/index.html' : url.pathname) })
            .catch(() => route.fulfill({ status: 404, body: '' }));
    });
    await startup(page, url);
    return { page, requests, links };
}

async function chooseBackground(page, scene) {
    await page.locator('#codeInput').focus();
    await page.keyboard.press('Control+Shift+g');
    await page.locator(scene ? `.backdrop-card[data-scene="${scene}"]` : '.backdrop-picker-off').click();
}

async function copyLink(page) {
    await page.evaluate(() => { window.copiedPermalink = null; });
    await page.keyboard.press('Control+l');
    await page.waitForFunction(() => window.copiedPermalink);
    return new URL(await page.evaluate(() => window.copiedPermalink));
}

const storage = page => page.evaluate(key => localStorage.getItem(key), STORAGE_KEY);
const remembered = () => ({
    enabled: true, year: 2024, day: 12, part: '2', dataset: 'full', minimized: true,
    puzzles: { '2024/12': { example: 'private example', full: 'private full input',
        expected: { '1': '11', '2': '22' }, code: { apl: 'MySavedSolution' } } },
});

test('AoC links round-trip puzzle, code, and background without replacing saved work or sharing input', async t => {
    const { page, requests, links } = await openEditor(t);
    await page.locator('#aocYear').selectOption('2025');
    await page.locator('#aocDay').selectOption('7');
    await page.locator('#aocPart2').click();
    await page.locator('#aocData').fill('private example');
    await page.locator('#aocFullTab').click();
    await page.locator('#aocData').fill('private full input');
    await page.locator('#aocExpected2').fill('private answer');
    await page.locator('#codeInput').fill(TREE_CODE);
    await page.locator('#aocMinimize').click(); // Flush the creator's saved puzzle.
    await chooseBackground(page, 'snow');
    const saved = await storage(page);
    await page.locator('#aocExpected2').focus(); // Sharing also works from AoC controls.
    const link = await copyLink(page);
    assert.deepEqual(Object.fromEntries(link.searchParams), { aoc: '1', year: '2025', day: '7', part: '2', bg: 'snow' });
    assert.ok(link.hash);
    assert.deepEqual(links.get(link.hash.slice(1)), { lang: 'apl', code: TREE_CODE });
    assert.ok(!JSON.stringify(requests).includes('private'));

    await startup(page, link.href);
    await page.locator('#explainTreeRoot').waitFor();
    assert.equal(await page.locator('#codeInput').textContent(), TREE_CODE);
    assert.equal(await page.locator('#aocPanel').isVisible(), true);
    assert.equal(await page.locator('#aocMinimize').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#aocMinimize').textContent(), 'Edit inputs');
    assert.equal(await page.locator('#aocData').isVisible(), false);
    assert.equal(await page.locator('#aocYear').inputValue(), '2025');
    assert.equal(await page.locator('#aocDay').inputValue(), '7');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#aocData').inputValue(), '');
    assert.equal(await page.locator('#aocExpected2').inputValue(), '');
    assert.equal(await page.locator('#aocExampleTab').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('body').getAttribute('data-matrix-scene'), 'snow');
    assert.equal(await page.locator('.aoc-tree-backdrop').count(), 1);
    assert.equal(await storage(page), saved);
    assert.deepEqual(await page.evaluate(() => window.aplEvaluation), { code: TREE_CODE, input: '' });
    assert.ok(!requests.some(request => request.path.endsWith('/eval')));

    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('#aocData').isVisible(), true);
    await page.locator('#codeInput').fill('7+8');
    await page.locator('#aocData').fill('temporary input');
    await page.locator('#aocExpected2').fill('15');
    await page.locator('#aocMinimize').click();
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    assert.equal(await storage(page), saved, 'shared edits and pagehide preserve the saved puzzle');

    await page.keyboard.press('Control+Shift+a');
    await page.locator('#codeInput').fill('1+2');
    const ordinary = await copyLink(page);
    assert.deepEqual(Object.fromEntries(ordinary.searchParams), { bg: 'snow' }, 'leaving AoC removes stale puzzle parameters');
    await startup(page, ordinary.href);
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    assert.equal(await page.locator('#codeInput').textContent(), '1+2');
    assert.equal(await storage(page), saved);

    await startup(page, '/?aoc=1&lang=apl');
    assert.equal(await page.locator('#codeInput').textContent(), TREE_CODE);
    assert.equal(await page.locator('#aocData').inputValue(), 'private full input');
    assert.equal(await page.locator('#aocExpected2').inputValue(), 'private answer');
});

test('ordinary links restore an animated background and ignore the reader\'s remembered AoC mode', async t => {
    const sender = await openEditor(t, { url: '/?aoc=0&lang=apl' });
    await sender.page.locator('#codeInput').fill('1+2');
    await chooseBackground(sender.page, 'creek');
    const link = await copyLink(sender.page);
    assert.deepEqual(Object.fromEntries(link.searchParams), { bg: 'creek' });
    const saved = remembered();
    const { page } = await openEditor(t, { url: link.href, savedState: saved, links: sender.links });
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    assert.equal(await page.locator('#codeInput').textContent(), '1+2');
    assert.equal(await page.locator('body').getAttribute('data-matrix-scene'), 'creek');
    assert.equal(await storage(page), JSON.stringify(saved));
    await chooseBackground(sender.page, null);
    const withoutBackground = await copyLink(sender.page);
    assert.equal(withoutBackground.search, '');
});

test('zen links restore Yosemite and preserve the current mode in empty and code links', async t => {
    const { page, requests, links } = await openEditor(t, { url: '/?aoc=0&lang=apl&zen=1&bg=yosemite' });
    const assertZen = async (page, enabled) => {
        assert.equal(await page.locator('#appFooter').isVisible(), !enabled);
        assert.equal(await page.locator('.bug-report').isVisible(), !enabled);
        assert.equal(await page.locator('body').evaluate(body => body.classList.contains('zen-mode')), enabled);
    };
    await assertZen(page, true);
    assert.equal(await page.locator('body').getAttribute('data-matrix-scene'), 'yosemite');
    const emptyLink = await copyLink(page);
    assert.equal(emptyLink.searchParams.get('zen'), '1');
    assert.equal(emptyLink.searchParams.get('bg'), 'yosemite');
    assert.equal(emptyLink.hash, '');
    assert.equal(requests.filter(request => request.path.endsWith('/p')).length, 0);
    await startup(page, emptyLink.href);
    await assertZen(page, true);

    await page.locator('#codeInput').fill('1+2');
    const codeLink = await copyLink(page);
    assert.equal(codeLink.searchParams.get('zen'), '1');
    assert.equal(codeLink.searchParams.get('bg'), 'yosemite');
    assert.ok(codeLink.hash);
    const reader = await openEditor(t, { url: codeLink.href, links });
    await reader.page.locator('#output.show').waitFor();
    await assertZen(reader.page, true);
    assert.equal(await reader.page.locator('#codeInput').textContent(), '1+2');
    assert.equal(await reader.page.locator('body').getAttribute('data-matrix-scene'), 'yosemite');
    await reader.page.evaluate(() => document.activeElement.blur());
    await reader.page.keyboard.press('Control+z');
    await assertZen(reader.page, false);
    const ordinaryLink = await copyLink(reader.page);
    assert.equal(ordinaryLink.searchParams.has('zen'), false, 'sharing uses the current mode instead of a stale URL parameter');
    await startup(reader.page, ordinaryLink.href);
    await assertZen(reader.page, false);
});

test('disabled, empty, and invalid zen parameters keep the controls visible', async t => {
    const { page } = await openEditor(t, { url: '/?aoc=0&lang=apl&zen=0' });
    for (const value of ['0', '', 'invalid']) {
        if (value !== '0') await startup(page, `/?aoc=0&lang=apl&zen=${value}`);
        assert.equal(await page.locator('#appFooter').isVisible(), true);
        assert.equal(await page.locator('.bug-report').isVisible(), true);
        assert.equal(await page.locator('body.zen-mode').count(), 0);
    }
});

test('older plain permalinks still open as ordinary code without private input', async t => {
    const saved = remembered();
    const { page, requests } = await openEditor(t, { url: '/#old1', savedState: saved,
        links: new Map([['old1', { lang: 'apl', code: '1+2' }]]) });
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    assert.equal(await page.locator('.matrix-backdrop').count(), 0);
    assert.deepEqual(await page.evaluate(() => window.aplEvaluation), { code: '1+2' });
    assert.ok(!requests.some(request => request.path.endsWith('/eval')));
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    assert.equal(await storage(page), JSON.stringify(saved));
    await page.locator('#codeInput').focus();
    const link = await copyLink(page);
    assert.equal(link.search, '', 'plain permalinks keep their existing format');
});

test('empty-editor links preserve AoC context and background without a permalink-server request', async t => {
    const { page, requests } = await openEditor(t);
    await page.locator('#aocYear').selectOption('2024');
    await page.locator('#aocDay').selectOption('25');
    await page.locator('#aocPart2').click();
    await chooseBackground(page, 'aurora');
    await page.locator('#codeInput').fill('');
    const link = await copyLink(page);
    assert.equal(link.hash, '');
    assert.equal(link.searchParams.get('lang'), 'apl');
    assert.equal(link.searchParams.get('year'), '2024');
    assert.equal(link.searchParams.get('day'), '25');
    assert.equal(link.searchParams.get('part'), '2');
    assert.equal(link.searchParams.get('bg'), 'aurora');
    assert.equal(requests.filter(request => request.path.endsWith('/p')).length, 0);
    await startup(page, link.href);
    assert.equal(await page.locator('#aocMinimize').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#aocYear').inputValue(), '2024');
    assert.equal(await page.locator('#aocDay').inputValue(), '25');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('body').getAttribute('data-matrix-scene'), 'aurora');
    await page.keyboard.press('Control+Shift+a');
    await page.locator('#codeInput').fill('');
    const ordinary = await copyLink(page);
    assert.equal(ordinary.searchParams.get('aoc'), '0');
    assert.equal(ordinary.searchParams.get('year'), null);
    assert.equal(ordinary.searchParams.get('bg'), 'aurora');
});

test('AoC link parameters are validated and unknown backgrounds are ignored', async t => {
    const saved = remembered();
    const { page } = await openEditor(t, { url: '/?aoc=1&year=9999&day=-2&part=bogus&bg=unknown#old1',
        savedState: saved, links: new Map([['old1', { lang: 'apl', code: TREE_CODE }]]) });
    await page.locator('#explainTreeRoot').waitFor();
    assert.equal(await page.locator('#aocYear').inputValue(), String(new Date().getFullYear()));
    assert.equal(await page.locator('#aocDay').inputValue(), '1');
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.matrix-backdrop').count(), 0);
    assert.equal(await page.locator('body').evaluate(body => getComputedStyle(body).opacity), '1');
    assert.equal(await storage(page), JSON.stringify(saved));
});

test('server-injected permalink codes also restore AoC and background URL settings', async t => {
    const { page } = await openEditor(t, { url: '/?aoc=1&year=2023&day=8&part=2&bg=personal-lofoten&lang=j',
        injectedCode: 'old1', links: new Map([['old1', { lang: 'apl', code: TREE_CODE }]]) });
    await page.locator('#explainTreeRoot').waitFor();
    assert.match(await page.locator('#codeInput').getAttribute('class'), /\bapl\b/);
    assert.equal(await page.locator('#aocMinimize').getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#aocYear').inputValue(), '2023');
    assert.equal(await page.locator('#aocDay').inputValue(), '8');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('body').getAttribute('data-matrix-scene'), 'personal-lofoten');
});

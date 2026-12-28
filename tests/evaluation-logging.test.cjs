const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function openEditor(t, { aoc = false, offline = false } = {}) {
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    t.after(() => page.close());
    const logs = [];
    await page.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin !== ORIGIN) {
            if (url.pathname.endsWith('/log')) {
                logs.push({ url: url.href, method: request.method(), body: request.postDataJSON() });
                if (offline) return route.abort();
            }
            return route.fulfill({ json: { ok: true } });
        }
        if (url.pathname.startsWith('/wasm/')) return route.abort();
        if (url.pathname === '/config.local.js') return route.fulfill({ body: '' });
        await route.fulfill({ path: path.join(ROOT, url.pathname === '/' ? '/index.html' : url.pathname) })
            .catch(() => route.fulfill({ status: 404, body: '' }));
    });
    await page.goto(`${ORIGIN}/?lang=apl${aoc ? '&aoc=1' : ''}`);
    await page.locator('#languageButton.startup-spinning').waitFor();
    await page.keyboard.press('Space');
    await page.locator('#languageButton.startup-spinning').waitFor({ state: 'hidden' });
    await page.evaluate(aoc => {
        ArrayBoxConfig.BACKEND_URL = aoc ? null : 'https://metrics.arraybox.test';
        window.aplCalls = [];
        // Exercise the editor's logging boundary without starting the Dyalog VM.
        // Real interpreter behavior is covered in tests/browser/apl.test.cjs.
        window.aplWasm.eval = async (code, input) => {
            window.aplCalls.push({ code, input });
            if (code === 'BrokenRuntime') throw new Error('APL runtime stopped');
            return code === "1+'a'"
                ? { success: false, output: 'DOMAIN ERROR' }
                : { success: true, output: '2', isAplFunction: false };
        };
    }, aoc);
    return { page, logs };
}

async function run(page, code, aoc) {
    await page.locator('#codeInput').fill(code);
    if (aoc) await page.locator('#aocRun').click();
    else await page.locator('#codeInput').press('Enter');
    await page.locator('#output.show').waitFor();
    return page.locator('#output').textContent();
}

for (const aoc of [false, true]) {
    test(`APL ${aoc ? 'AoC' : 'ordinary'} evaluations log successes and failures once`, async t => {
        const { page, logs } = await openEditor(t, { aoc });
        const input = 'private-puzzle-input\n';
        if (aoc) await page.locator('#aocData').fill(input);
        for (const [code, output, success] of [
            ['1+1', '2', true],
            ["1+'a'", 'DOMAIN ERROR', false],
            ['BrokenRuntime', 'APL runtime stopped', false],
        ]) {
            const response = page.waitForResponse(response => response.url().endsWith('/log'));
            assert.equal(await run(page, code, aoc), output);
            await response;
            const log = logs.at(-1);
            assert.equal(log.url, aoc ? 'http://localhost:8082/log' : 'https://metrics.arraybox.test/api/log/log');
            assert.equal(log.method, 'POST');
            assert.deepEqual(Object.keys(log.body).sort(), ['code', 'duration', 'language', 'success']);
            assert.deepEqual({ ...log.body, duration: 0 }, { language: 'apl', code, success, duration: 0 });
            assert.ok(Number.isInteger(log.body.duration) && log.body.duration >= 0);
        }
        assert.equal(logs.length, 3);
        assert.deepEqual(await page.evaluate(() => window.aplCalls), [
            { code: '1+1', input: aoc ? input : undefined },
            { code: "1+'a'", input: aoc ? input : undefined },
            { code: 'BrokenRuntime', input: aoc ? input : undefined },
        ]);
        assert.ok(!JSON.stringify(logs).includes(input.trim()));
    });
}

test('APL results still display when the log service is unavailable', async t => {
    const { page, logs } = await openEditor(t, { offline: true });
    const failed = page.waitForEvent('requestfailed', request => request.url().endsWith('/log'));
    assert.equal(await run(page, '1+1', false), '2');
    await failed;
    assert.equal(logs.length, 1);
    assert.equal(await page.locator('#output.error').count(), 0);
});

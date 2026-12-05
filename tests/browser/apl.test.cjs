const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
let browser, origin, page;
const servers = [];

async function serve(isolation = true) {
    const child = spawn(process.execPath, ['scripts/serve-local.mjs'], {
        cwd: ROOT, env: { ...process.env, PORT: '0', ISOLATION: isolation ? '1' : '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    servers.push(child);
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Preview did not start')), 10_000);
        let output = '';
        child.stdout.on('data', data => {
            output += data;
            const match = /http:\/\/localhost:(\d+)/.exec(output);
            if (match) { clearTimeout(timer); resolve(`http://localhost:${match[1]}`); }
        });
        child.once('error', reject);
        child.once('exit', code => { clearTimeout(timer); reject(new Error(`Preview exited: ${code}`)); });
    });
}

async function open(url) {
    const page = await browser.newPage();
    // The interpreter must work with every external request blocked, including
    // the old APL backend and any network proxy. All runtime files are local.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin
        ? route.continue() : route.abort());
    await page.goto(url);
    await page.waitForFunction(() => Boolean(window.aplWasm));
    return page;
}
const evaluate = (code, input) => page.evaluate(({ code, input }) => window.aplWasm.eval(code, input), { code, input });

before(async () => {
    origin = await serve();
    browser = await chromium.launch();
    page = await open(`${origin}/?aoc=1&lang=apl`);
});
after(async () => {
    await browser?.close();
    for (const child of servers) child.kill();
});

test('Dyalog loads lazily, restores a snapshot, and evaluates locally', async () => {
    const assets = [];
    page.on('request', request => { if (request.url().includes('/wasm/apl/')) assets.push(request.url()); });
    assert.equal(await page.evaluate(() => window.aplWasm.isReady()), false);
    assert.deepEqual(await evaluate('1+1'), { success: true, output: '2', isAplFunction: false });
    assert.ok(assets.some(url => url.endsWith('dyalog.snapshot.br')));
    assert.match(await page.evaluate(() => window.aplWasm.version()), /^21\.0/);
});

test('consecutive runs read fresh source, handle multiline dfns, and isolate variables', async () => {
    for (const [code, output] of [
        ['a←1 ⋄ a+2', '3'], ['a←2 ⋄ a+3', '5'],
        ['F←{\n x←⍵+1\n x×2\n}\nF 10', '22'],
        ["'it''s ⍝ text' ⍝ a real comment\n⍝ trailing comment", "it's ⍝ text"],
        ['⎕←1\n2+3', '1\n5'], ['⎕ ← 7', '7'],
        ['⍝ only a comment', ''],
    ]) {
        const result = await evaluate(code);
        assert.equal(result.success, true, `${code}: ${result.output}`);
        assert.equal(result.output, output, code);
    }
    assert.equal((await evaluate('a')).success, false);
});

test('nested APL results and quad output retain boxing inside functions', async () => {
    const boxed = '┌───┬───┐\n│1 2│3 4│\n└───┴───┘';
    const grouped = '┌───┬─────┬───┐\n│1 1│1 1 1│1 1│\n└───┴─────┴───┘';
    const code = 'Mco←⊆⍨\n⎕←data←1 1 0 1 1 1 0 0 1 1\nMco data';
    const expected = '1 1 0 1 1 1 0 0 1 1\n' + grouped;
    for (const [source, output] of [
        ['(1 2)(3 4)', boxed],
        ['⎕←(1 2)(3 4)', boxed],
        ['⎕←(1 2)(3 4)\n42', boxed + '\n42'],
        ['F←{⎕←(⍵)(⍵+2) ⋄ 0}\nF 1 2', boxed + '\n0'],
        [code, expected],
    ]) {
        const result = await evaluate(source);
        assert.equal(result.success, true, result.output);
        assert.equal(result.isAplFunction, false);
        assert.equal(result.output, output, source);
    }

    await page.locator('#codeInput').fill(code);
    await page.locator('#aocRun').click();
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#output').textContent(), expected);
    assert.equal(await page.locator('#explainTreeRoot').count(), 0, 'boxed arrays are displayed as data');
});

test('Dyalog train output and function metadata reach ArrayBox', async () => {
    for (const code of ['(+/÷≢)', '+⍨', 'F←{⍵+1}']) {
        const result = await evaluate(code);
        assert.equal(result.success, true, result.output);
        assert.equal(result.isAplFunction, true, code);
        assert.ok(result.output.trim());
    }
    assert.match((await evaluate('(+/÷≢)')).output, /┼/);
});

test('quad output precedes only the final expression and its interactive train tree', async () => {
    const expression = '∘.×⍨⍳';
    const code = `⎕ ← 1+⍳5\n⎕ ← 'hello'\n${expression}`;
    const result = await evaluate(code);
    assert.equal(result.success, true, result.output);
    assert.equal(result.aplFunctionTree.source, expression);
    assert.equal(result.aplFunctionTree.stdout, '2 3 4 5 6\nhello\n');
    assert.equal(result.output, result.aplFunctionTree.stdout + result.aplFunctionTree.text);
    assert.ok(!result.aplFunctionTree.text.includes('hello'));

    // Exercise the real UI in both AoC and ordinary Box mode.
    for (const aoc of [true, false]) {
        if (!aoc) await page.keyboard.press('Control+Shift+a');
        await page.locator('#codeInput').fill(code);
        if (aoc) await page.locator('#aocRun').click();
        else await page.locator('#codeInput').press('Enter');
        await page.locator('#explainTreeRoot').waitFor();
        const tree = page.locator('#explainTreeRoot');
        const source = await tree.locator('.explain-source-char').allTextContents();
        assert.equal(source.join(''), expression);
        assert.ok(!(await tree.textContent()).includes('hello'));
        const output = await page.locator('#output').textContent();
        assert.match(output, /^2 3 4 5 6\nhello\n/);
        assert.ok(!output.includes('⎕'));
        assert.ok(await tree.locator('[data-groups]').count(), 'the final expression retains hover groups');
    }
    await page.keyboard.press('Control+Shift+a');
});

test('APL errors do not suspend the interpreter or contaminate the next run', async () => {
    for (const [code, error] of [['Missing', /VALUE ERROR/], ["1+'a'", /DOMAIN ERROR/], ['1+', /SYNTAX ERROR/], ['F←{', /SYNTAX ERROR/]]) {
        const result = await evaluate(code);
        assert.equal(result.success, false);
        assert.match(result.output, error);
        assert.equal((await evaluate('2+3')).output, '5');
    }
});

test('files carry long source and Unicode AoC data without terminal limits or code injection', async () => {
    assert.equal((await evaluate(`≢'${'x'.repeat(5000)}'`)).output, '5000');
    for (const input of ['', 'a\n\nb\n', " a\r\n\n🥳\t' ⋄ ⎕←999\r", 'x'.repeat(50_000)]) {
        const lines = input.replace(/\r\n?/g, '\n').split('\n');
        if (!input || lines.at(-1) === '') lines.pop();
        for (const [code, expected] of [['≢input', Array.from(input).length], ['≢lines', lines.length], ['≢⍴lines', 1]]) {
            const result = await evaluate(code, input);
            assert.equal(result.success, true, result.output);
            assert.equal(result.output, String(expected), code);
        }
    }
});

test('the AoC editor evaluates APL and checks expected answers without a backend', async () => {
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#aocExpected1').fill('3');
    await page.locator('#codeInput').fill('≢lines');
    await page.locator('#aocRun').click();
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#output').textContent(), '3');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    assert.equal(await page.locator('#loadingIndicator.show').count(), 0);
});

test('interactive input fails promptly and a subsequent evaluation restarts Dyalog', async () => {
    const result = await evaluate('⎕');
    assert.equal(result.success, false);
    assert.match(result.output, /Interactive APL input/);
    assert.equal((await evaluate('4+5')).output, '9');
});

test('a timeout terminates the real VM and the next evaluation recovers', async () => {
    await page.evaluate(async () => {
        await window.aplWasm.reset();
        const { createAplRunner } = await import('/src/apl-runner.js');
        // Use the production deadline for both cancellation and recovery. A
        // 500 ms override can also time out normal VM I/O on shared CI hosts.
        window.aplWasm = createAplRunner();
    });
    const result = await evaluate('⎕DL 20');
    assert.equal(result.success, false);
    assert.match(result.output, /timed out/);
    assert.equal(await page.evaluate(() => window.aplWasm.isReady()), false);
    const recovered = await evaluate('6+7');
    assert.equal(recovered.success, true, recovered.output);
    assert.equal(recovered.output, '13');
    assert.equal(await page.evaluate(() => window.aplWasm.isReady()), true);
});

test('static hosting becomes isolated through a service worker and runs Dyalog', async () => {
    const base = await serve(false);
    const staticPage = await open(`${base}/?aoc=1&lang=apl`);
    try {
        assert.equal(await staticPage.evaluate(() => crossOriginIsolated && Boolean(navigator.serviceWorker.controller)), true);
        assert.equal((await staticPage.evaluate(() => window.aplWasm.eval('3×4'))).output, '12');
        await staticPage.reload();
        await staticPage.waitForFunction(() => Boolean(window.aplWasm));
        assert.equal(await staticPage.evaluate(() => crossOriginIsolated), true);
        assert.equal((await staticPage.evaluate(() => window.aplWasm.eval('7+8'))).output, '15');
    } finally {
        await staticPage.close();
    }
});

test('a missing snapshot falls back to a real cold boot', { timeout: 180_000 }, async () => {
    const coldPage = await open(`${origin}/?aoc=1&lang=apl`);
    try {
        await coldPage.route('**/dyalog.snapshot.br', route => route.fulfill({ status: 404, body: '' }));
        const { result, states } = await coldPage.evaluate(async () => {
            const { createAplRunner } = await import('/src/apl-runner.js');
            const states = [];
            const runner = createAplRunner({ onStatus: state => states.push(state) });
            return { result: await runner.eval('1+1'), states };
        });
        assert.equal(result.success, true, result.output);
        assert.equal(result.output, '2');
        assert.ok(states.some(state => state.state === 'starting' && state.warm === false));
    } finally {
        await coldPage.close();
    }
});

test('missing runtime files report how to prepare the browser interpreter', async () => {
    const missing = await open(`${origin}/?lang=apl`);
    try {
        await missing.route('**/wasm/apl/**', route => route.fulfill({ status: 404, body: '' }));
        const result = await missing.evaluate(() => window.aplWasm.eval('1+1'));
        assert.equal(result.success, false);
        assert.match(result.output, /npm run setup:apl/);
    } finally {
        await missing.close();
    }
});

test('missing browser features produce a useful error without contacting a backend', async () => {
    const unsupported = await browser.newPage();
    try {
        await unsupported.addInitScript(() => { WebAssembly.Suspending = undefined; });
        await unsupported.goto(`${origin}/?lang=apl`);
        await unsupported.waitForFunction(() => Boolean(window.aplWasm));
        const result = await unsupported.evaluate(() => window.aplWasm.eval('1+1'));
        assert.equal(result.success, false);
        assert.match(result.output, /WebAssembly JSPI/);
    } finally {
        await unsupported.close();
    }
});

const assert = require('node:assert/strict');
const path = require('node:path');
const { existsSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { homedir } = require('node:os');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
const WASI_URL = 'https://unpkg.com/@bjorn3/browser_wasi_shim@0.4.1/dist/';
const WASI_ROOT = path.dirname(require.resolve('@bjorn3/browser_wasi_shim'));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function openEditor(t, language = 'bqn', allRuntimes = false, savedState) {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async () => {} }, configurable: true,
    }));
    if (savedState) await page.addInitScript(saved => {
        if (!localStorage.getItem('arraybox.aoc.v1')) localStorage.setItem('arraybox.aoc.v1', JSON.stringify(saved));
    }, savedState);
    t.after(() => page.close());
    const requests = [];
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.href.startsWith(WASI_URL)) return route.fulfill({ path: path.join(WASI_ROOT, url.href.slice(WASI_URL.length)) });
        if (url.origin !== ORIGIN) {
            if (route.request().method() === 'POST') requests.push({ path: url.pathname, body: route.request().postDataJSON() });
            if (url.pathname.endsWith('/p')) return route.fulfill({ json: { success: true, id: 'test123' } });
            return route.fulfill({ json: { ok: true } });
        }
        if (!allRuntimes && url.pathname.startsWith('/wasm/') &&
            !url.pathname.startsWith(language === 'uiua' ? '/wasm/uiua_wasm' : `/wasm/${language}/`)) return route.abort();
        await route.fulfill({ path: path.join(ROOT, url.pathname === '/' ? '/index.html' : url.pathname) })
            .catch(() => route.fulfill({ status: 404, body: '' }));
    });
    await page.goto(`${ORIGIN}/?aoc=1&lang=${language}`);
    await page.waitForFunction(lang => document.getElementById('codeInput').classList.contains(lang) &&
        document.getElementById('codeInput').textContent.length &&
        !document.getElementById('languageButton').classList.contains('startup-spinning'), language);
    await page.waitForFunction(lang => ({ bqn: window.cbqnWasm, uiua: window.uiuaWasm, j: window.jWasm,
        kap: window.kapJs, tinyapl: window.tinyaplWasm })[lang]?.isReady(), language);
    return { page, requests };
}

async function run(page) {
    await page.locator('#aocRun').click();
    await page.locator('#output.show').waitFor();
    assert.equal(await page.locator('#aocRun').isDisabled(), false);
    return page.locator('#output').textContent();
}

test('line input keeps whitespace and blank lines, removing exactly one final terminator', async () => {
    const { inputLines, prepareAocCode } = await import('../src/aoc-input.js');
    for (const [text, expected] of [
        ['', []], ['\n', ['']], ['a\n\n', ['a', '']], [' a \r\n\r\nb\r', [' a ', '', 'b']],
    ]) assert.deepEqual(inputLines(text), expected);
    assert.equal(prepareAocCode('bqn', '1+2', undefined), '1+2');
});

test('real browser runtimes receive raw Unicode text and a vector of lines without executing input', async t => {
    const { page } = await openEditor(t, 'bqn', true);
    await page.waitForFunction(() => window.jWasm?.isReady() && window.kapJs?.isReady() &&
        window.uiuaWasm?.isReady() && window.tinyaplWasm?.isReady());
    const cases = ['', 'a', '\n', 'ab\n\nc\n', '  "⍘\'\\\t🥳 ⋄ ⎕←999\r\n\r\n'];
    const outputs = await page.evaluate(async cases => {
        const { aocPrelude, aocNames } = await import('/src/aoc-input.js');
        const results = [];
        const runners = { bqn: window.cbqnWasm, j: window.jWasm, kap: window.kapJs,
            tinyapl: window.tinyaplWasm, uiua: window.uiuaWasm };
        for (const [lang, runner] of Object.entries(runners)) {
            for (const text of cases) {
                for (const target of ['input', 'lines']) {
                    const name = aocNames(lang)[target];
                    const count = lang === 'bqn' ? `≠${name}` : lang === 'j' ? `#${name}`
                        : lang === 'uiua' ? `⧻ ${name}` : `≢${name}`;
                    results.push({ lang, text, target, result: await runner.eval(aocPrelude(lang, text) + count) });
                }
                const rank = lang === 'bqn' ? '≠≢lines' : lang === 'j' ? '#$lines'
                    : lang === 'uiua' ? '⧻△ Lines' : '≢⍴lines';
                results.push({ lang, text, target: 'rank', result: await runner.eval(aocPrelude(lang, text) + rank) });
            }
        }
        return results;
    }, cases);
    const { inputLines } = await import('../src/aoc-input.js');
    for (const { lang, text, target, result } of outputs) {
        const expected = target === 'rank' ? 1 : target === 'input' ? Array.from(text).length : inputLines(text).length;
        assert.equal(result.success, true, `${lang} ${target}: ${result.output}`);
        assert.equal(result.output.trim(), String(expected), `${lang} ${target}: ${JSON.stringify(text)}`);
    }
});

test('paste, expected answers, full input, imports, persistence, and puzzle switching work together', async t => {
    const { page } = await openEditor(t);
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#aocData').press('End');
    await page.keyboard.type('four');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'aocData');
    assert.equal(await page.locator('#codeInput').textContent(), '≠lines');
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#aocExpected1').fill('3');
    assert.equal(await run(page), '3');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    await page.locator('#aocExpected1').fill('4');
    await run(page);
    assert.match(await page.locator('#aocStatus').textContent(), /Expected 4; result did not match/);
    assert.equal(await page.locator('.aoc-status-output').textContent(), '3');
    await page.locator('#aocFullTab').click();
    assert.equal(await page.locator('#aocData').inputValue(), '');
    await page.locator('#aocFile').setInputFiles({ name: 'input.txt', mimeType: 'text/plain', buffer: Buffer.from(' a \n\nb\n\n') });
    await page.waitForFunction(() => document.getElementById('aocData').value === ' a \n\nb\n\n');
    assert.equal(await run(page), '4');
    await page.locator('#aocDay').selectOption('2');
    assert.equal(await page.locator('#aocData').inputValue(), '');
    await page.locator('#aocDay').selectOption('1');
    assert.equal(await page.locator('#aocData').inputValue(), ' a \n\nb\n\n');
    await page.reload();
    await page.waitForFunction(() => document.getElementById('codeInput').textContent === '≠lines');
    assert.equal(await page.locator('#aocData').inputValue(), ' a \n\nb\n\n');
    await page.locator('#aocExampleTab').click();
    assert.equal(await page.locator('#aocData').inputValue(), 'one\n\nthree\n');
    assert.equal(await page.locator('#aocExpected1').inputValue(), '4');
    await page.locator('#aocPart2').click();
    assert.equal(await page.locator('#aocExpected2').inputValue(), '');
    await page.locator('#aocPart1').click();
    assert.equal(await page.locator('#aocExpected1').inputValue(), '4');
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    assert.equal(await page.locator('#codeInput').textContent(), '');
});

test('Ctrl+Shift+A toggles AoC from the editor and data panel without a mode button', async t => {
    const { page } = await openEditor(t);
    assert.equal(await page.locator('#aocToggle').count(), 0);
    await page.locator('#aocData').fill('a\nb\n');
    await page.locator('#aocData').focus();
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'codeInput');
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocPanel').isVisible(), true);
    assert.equal(await page.locator('#aocData').inputValue(), 'a\nb\n');
    assert.equal(await page.locator('#codeInput').textContent(), '≠lines');
    await page.locator('#aocExpected1').focus();
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
});

test('minimized AoC keeps evaluation controls, saves its state, and restores inputs', async t => {
    const { page } = await openEditor(t);
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#aocExpected1').fill('3');
    const expandedHeight = (await page.locator('#aocPanel').boundingBox()).height;
    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('#aocMinimize').textContent(), 'Edit inputs');
    assert.equal(await page.locator('#aocMinimize').getAttribute('aria-expanded'), 'false');
    for (const id of ['aocData', 'aocYear', 'aocFile', 'aocBinding', 'aocStorage']) {
        assert.equal(await page.locator('#' + id).isVisible(), false, id);
    }
    for (const id of ['aocExampleTab', 'aocFullTab', 'aocRun', 'aocPuzzleSummary', 'aocPart1', 'aocPart2', 'aocExpected1', 'aocExpected2']) {
        assert.equal(await page.locator('#' + id).isVisible(), true, id);
    }
    assert.ok((await page.locator('#aocPanel').boundingBox()).height < expandedHeight / 2);
    assert.equal(await run(page), '3');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    await page.locator('#aocFullTab').click();
    assert.equal(await run(page), '0');
    await page.locator('#aocExampleTab').click();
    assert.equal(await run(page), '3');
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocPanel').isVisible(), false);
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.locator('#aocData').isVisible(), false);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#codeInput').textContent === '≠lines');
    assert.equal(await page.locator('#aocData').isVisible(), false);
    assert.equal(await page.locator('#aocMinimize').textContent(), 'Edit inputs');
    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('#aocData').inputValue(), 'one\n\nthree\n');
    assert.equal(await page.locator('#aocExpected1').inputValue(), '3');
});

test('part toggles share solution code while keeping independent expected answers and saved puzzle state', async t => {
    const { page } = await openEditor(t);
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#aocExpected1').fill('3');
    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('#aocPart').count(), 0, 'the part dropdown is replaced');
    await page.locator('#aocExpected2').fill('30');
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'false');
    assert.equal(await run(page), '3');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    await page.locator('#aocPart2').click();
    await page.locator('#codeInput').fill('10×≠lines');
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await run(page), '30');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    await page.locator('#aocPart1').click();
    assert.equal(await page.locator('#codeInput').textContent(), '10×≠lines');
    await page.locator('#aocExpected1').fill('30');
    await page.locator('#aocExpected2').fill('40');
    assert.equal(await run(page), '30');
    assert.match(await page.locator('#aocStatus').textContent(), /matches/);
    await page.locator('#aocPart2').click();
    assert.equal(await page.locator('#codeInput').textContent(), '10×≠lines');
    await run(page);
    assert.match(await page.locator('#aocStatus').textContent(), /Expected 40/);
    await page.locator('#aocFullTab').click();
    assert.equal(await page.locator('#aocExpected1').isVisible(), true);
    assert.equal(await page.locator('#aocExpected2').isVisible(), true);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#codeInput').textContent === '10×≠lines');
    assert.equal(await page.locator('#aocData').isVisible(), false);
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#aocExpected1').inputValue(), '30');
    assert.equal(await page.locator('#aocExpected2').inputValue(), '40');
    await page.locator('#aocMinimize').click();
    await page.locator('#aocDay').selectOption('2');
    assert.equal(await page.locator('#codeInput').textContent(), '≠lines');
    assert.equal(await page.locator('#aocExpected1').inputValue(), '');
    assert.equal(await page.locator('#aocExpected2').inputValue(), '');
    await page.locator('#aocDay').selectOption('1');
    assert.equal(await page.locator('#codeInput').textContent(), '10×≠lines');
    assert.equal(await page.locator('#aocExpected1').inputValue(), '30');
    assert.equal(await page.locator('#aocExpected2').inputValue(), '40');
});

test('Ctrl+Left/Right selects AoC parts without moving the editor selection or changing datasets', async t => {
    const { page } = await openEditor(t);
    await page.locator('#codeInput').fill('1 + 2');
    await page.evaluate(() => getSelection().selectAllChildren(document.getElementById('codeInput')));
    await page.keyboard.press('Control+ArrowRight');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#aocPuzzleLink').getAttribute('href'), /#part2$/);
    assert.equal(await page.evaluate(() => getSelection().toString()), '1 + 2');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'codeInput');
    await page.keyboard.press('Control+ArrowRight');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Control+ArrowLeft');
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#codeInput').textContent(), '1 + 2');
    assert.equal(await page.evaluate(() => getSelection().toString()), '1 + 2');
    await page.locator('#aocMinimize').click();
    await page.locator('#aocExampleTab').focus();
    await page.keyboard.press('Control+ArrowRight');
    assert.equal(await page.locator('#aocPart2').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#aocExampleTab').getAttribute('aria-selected'), 'true');
    await page.locator('#aocExpected2').focus();
    await page.keyboard.press('Control+ArrowLeft');
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'true');
    const ignored = await page.evaluate(() => [
        { shiftKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }, { keyCode: 229 },
    ].map(modifiers => {
        const event = new KeyboardEvent('keydown', {
            key: 'ArrowRight', ctrlKey: true, bubbles: true, cancelable: true, ...modifiers,
        });
        document.getElementById('codeInput').dispatchEvent(event);
        return event.defaultPrevented;
    }));
    assert.deepEqual(ignored, [false, false, false, false, false]);
    assert.equal(await page.locator('#aocPart1').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Control+Shift+a');
    assert.equal(await page.evaluate(() => {
        const event = new KeyboardEvent('keydown', { key: 'ArrowRight', ctrlKey: true, bubbles: true, cancelable: true });
        document.getElementById('codeInput').dispatchEvent(event);
        return event.defaultPrevented;
    }), false, 'ordinary Ctrl+word navigation remains available outside AoC');
});

test('legacy per-part code migrates to a shared solution while retaining both original versions', async t => {
    const { page } = await openEditor(t, 'bqn', false, {
        enabled: true, year: 2025, day: 1, part: '2', puzzles: {
            '2025/1': { code: { '1:bqn': '1+2', '2:bqn': '3+4', '1:apl': '1+20' } },
            '2025/2': { code: { '1:bqn': '7+8' } },
            '2025/3': { code: { '2:bqn': '' } },
            '2025/4': { code: { bqn: '9+10', '2:bqn': '0' } },
        },
    });
    assert.equal(await page.locator('#codeInput').textContent(), '3+4');
    await page.locator('#aocPart1').click();
    assert.equal(await page.locator('#codeInput').textContent(), '3+4');
    await page.locator('#codeInput').fill('5+6');
    await page.locator('#aocPart2').click();
    assert.equal(await page.locator('#codeInput').textContent(), '5+6');
    await page.locator('#languageButton').click();
    await page.locator('.dropdown-item[data-lang="apl"]').click();
    assert.equal(await page.locator('#codeInput').textContent(), '1+20');
    await page.locator('#languageButton').click();
    await page.locator('.dropdown-item[data-lang="bqn"]').click();
    assert.equal(await page.locator('#codeInput').textContent(), '5+6');
    await page.locator('#aocDay').selectOption('2');
    assert.equal(await page.locator('#codeInput').textContent(), '7+8');
    await page.locator('#aocDay').selectOption('3');
    assert.equal(await page.locator('#codeInput').textContent(), '');
    await page.locator('#aocDay').selectOption('4');
    assert.equal(await page.locator('#codeInput').textContent(), '9+10');
    await page.locator('#aocDay').selectOption('1');
    await page.reload();
    await page.waitForFunction(() => document.getElementById('codeInput').textContent === '5+6');
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('arraybox.aoc.v1')).puzzles['2025/1'].code), {
        bqn: '5+6', apl: '1+20', '1:bqn': '1+2', '2:bqn': '3+4', '1:apl': '1+20',
    });
});

test('AoC train trees have white, red, and green lights and gold garlands without changing text or hover behavior', async t => {
    const { page } = await openEditor(t);
    await page.locator('#codeInput').fill('+´÷≠');
    const text = await run(page);
    assert.equal(await page.locator('#aocStatus').textContent(), '', 'a train tree does not create an answer check');
    const tree = page.locator('#explainTreeRoot');
    assert.equal(await tree.textContent(), text);
    assert.ok(await tree.locator('.aoc-tree-light').count());
    assert.ok(await tree.locator('.aoc-tree-tinsel').count());
    assert.equal(await tree.locator('.aoc-tree-backdrop').count(), 1);
    assert.equal(await tree.locator('.aoc-tree-backdrop').getAttribute('aria-hidden'), 'true');
    const bulb = tree.locator('.aoc-tree-light').first();
    const style = () => bulb.evaluate(el => {
        const after = getComputedStyle(el, '::after');
        return { animation: after.animationName, background: after.backgroundColor, events: after.pointerEvents };
    });
    const colors = await tree.locator('.aoc-tree-light').evaluateAll(lights =>
        [...new Set(lights.map(el => getComputedStyle(el, '::after').backgroundColor))]);
    assert.deepEqual(colors.sort(), ['rgb(255, 255, 255)', 'rgb(255, 77, 90)', 'rgb(80, 224, 128)'].sort());
    assert.equal((await style()).animation, 'aoc-light-twinkle');
    assert.equal((await style()).events, 'none');
    const source = tree.locator('.explain-source-char[data-groups]').first();
    await source.hover();
    await page.locator('#explainTooltip.show').waitFor();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal((await style()).animation, 'none');
    assert.equal(await tree.textContent(), text);
    await page.keyboard.press('Control+Shift+a');
    await page.locator('#codeInput').fill('+´÷≠');
    await page.keyboard.press('Enter');
    await page.locator('#explainTreeRoot').waitFor();
    assert.equal(await page.locator('.aoc-tree-branch').count(), 0);
    assert.equal(await page.locator('.aoc-tree-backdrop').count(), 0);
});

test('TinyAPL uses the same tightened train tree in AoC and normal modes', async t => {
    const { page } = await openEditor(t, 'tinyapl');
    async function assertCentered() {
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const padding = await page.locator('.explain-tree-diagram').evaluate(diagram => {
            const box = diagram.closest('#output').getBoundingClientRect();
            const walker = document.createTreeWalker(diagram, NodeFilter.SHOW_TEXT);
            let left = Infinity, right = -Infinity;
            while (walker.nextNode()) {
                const node = walker.currentNode;
                let offset = 0;
                for (const char of node.textContent) {
                    if (char.trim()) {
                        const range = document.createRange();
                        range.setStart(node, offset);
                        range.setEnd(node, offset + char.length);
                        const bounds = range.getBoundingClientRect();
                        left = Math.min(left, bounds.left);
                        right = Math.max(right, bounds.right);
                    }
                    offset += char.length;
                }
            }
            return { left: left - box.left, right: box.right - right };
        });
        assert.ok(Math.abs(padding.left - padding.right) < 1, JSON.stringify(padding));
    }
    const code = "⦅+/6-6|·-⌺0÷'roygbv'∘⍳⦆∘⦅'rvbgyo'∊≠⊣⦆";
    await page.locator('#codeInput').fill(code);
    const text = await run(page);
    const tree = page.locator('#explainTreeRoot');
    assert.equal(await tree.textContent(), text);
    assert.equal(Math.max(...text.split('\n').slice(1).map(row => [...row].length)), 26);
    assert.ok(await tree.locator('.aoc-tree-light').count());
    assert.ok(await tree.locator('.aoc-tree-tinsel').count());
    assert.equal(await tree.locator('.aoc-tree-backdrop').count(), 1);
    for (const width of [1540, 600]) {
        await page.setViewportSize({ width, height: 1100 });
        await page.locator('#codeInput').press('Enter');
        await page.locator('#output.show').waitFor();
        await assertCentered();
    }
    await tree.locator('.explain-source-char').filter({ hasText: '∊' }).hover();
    await page.locator('#explainTooltip.show').waitFor();
    assert.equal(await page.locator('#explainTooltipName').textContent(), '3-train (fork)');

    await page.keyboard.press('Control+Shift+a');
    await page.locator('#codeInput').fill(code);
    await page.keyboard.press('Enter');
    await page.locator('#output.show').waitFor();
    assert.equal(await tree.textContent(), text);
    assert.equal(await tree.locator('.aoc-tree-light, .aoc-tree-backdrop').count(), 0);
    for (const width of [1540, 600]) {
        await page.setViewportSize({ width, height: 1100 });
        await page.locator('#codeInput').press('Enter');
        await page.locator('#output.show').waitFor();
        await assertCentered();
    }
    await tree.locator('.explain-source-char').filter({ hasText: '∊' }).hover();
    await page.locator('#explainTooltip.show').waitFor();
    assert.equal(await page.locator('#explainTooltipName').textContent(), '3-train (fork)');
});

test('BQN, J, and TinyAPL train trees preserve the last answer check after edits', async t => {
    for (const [language, starter, train] of [
        ['bqn', '≠lines', '+´÷≠'],
        ['j', '#lines', '(+/ % #)'],
        ['tinyapl', '≢lines', '⦅+/÷≠⦆'],
    ]) await t.test(language, async t => {
        const { page } = await openEditor(t, language);
        const status = page.locator('#aocStatus');
        await page.locator('#aocData').fill('one\n\nthree\n');
        await page.locator('#aocExpected1').fill('3');
        assert.equal(await run(page), '3');
        const passing = await status.innerHTML();
        await page.locator('#codeInput').fill(train);
        await run(page);
        await page.locator('#explainTreeRoot').waitFor();
        assert.equal(await status.innerHTML(), passing);
        assert.equal(await status.getAttribute('class'), 'aoc-status aoc-pass');

        await page.locator('#aocExpected1').fill('4');
        await page.locator('#codeInput').fill(starter);
        await run(page);
        const failing = await status.innerHTML();
        assert.match(await status.textContent(), /Expected 4/);
        await page.locator('#codeInput').fill(train);
        for (let repeat = 0; repeat < 2; repeat++) {
            await run(page);
            await page.locator('#explainTreeRoot').waitFor();
            assert.equal(await status.innerHTML(), failing);
            assert.equal(await status.getAttribute('class'), 'aoc-status aoc-fail');
            assert.equal(await page.locator('.aoc-status-output').textContent(), '3');
        }
        await page.locator('#aocData').fill('new input');
        await run(page);
        assert.equal(await status.textContent(), '', 'a check for different input is not restored');
        await page.locator('#codeInput').fill(starter);
        assert.equal(await run(page), '1');
        assert.match(await status.textContent(), /Expected 4/);
    });
});

test('evaluating a selected BQN train leaves the existing answer-check status intact', async t => {
    const { page } = await openEditor(t);
    await page.locator('#aocExpected1').fill('3');
    await page.locator('#codeInput').fill('(+´÷≠)⟨1,2,6⟩');
    assert.equal(await run(page), '3');
    const passing = await page.locator('#aocStatus').innerHTML();
    await page.locator('#codeInput').focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    for (let index = 0; index < 4; index++) await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(() => getSelection().toString()), '+´÷≠');
    await page.keyboard.press('Shift+Enter');
    await page.locator('#explainTreeRoot').waitFor();
    assert.equal(await page.locator('#aocStatus').innerHTML(), passing);
    assert.equal(await page.locator('#codeInput').textContent(), '(+´÷≠)⟨1,2,6⟩');
});

test('APL fork and metadata-based trees preserve checks while boxed answers are still checked', async t => {
    const { page } = await openEditor(t);
    // Exercise the optional proxy here; tests/browser/apl.test.cjs uses a real VM.
    await page.evaluate(() => { ArrayBoxConfig.APL_RUNTIME = 'server'; });
    await page.route('**/eval', route => {
        const { code } = route.request().postDataJSON();
        const results = {
            '≢lines': { output: '3' },
            '(+/÷≢)': { output: '┌─┼─┐\n/ ÷ ≢\n│\n+' },
            '+⍨': { output: ' ⍨\n┌─┘\n+', isAplFunction: true },
            "⊂'3'": { output: '┌─┐\n│3│\n└─┘' },
        };
        return route.fulfill({ json: { success: true, ...results[code] } });
    });
    await page.locator('#languageButton').click();
    await page.locator('.dropdown-item[data-lang="apl"]').click();
    await page.locator('#aocExpected1').fill('3');
    assert.equal(await run(page), '3');
    const passing = await page.locator('#aocStatus').innerHTML();
    for (const code of ['(+/÷≢)', '+⍨']) {
        await page.locator('#codeInput').fill(code);
        await run(page);
        await page.locator('#explainTreeRoot').waitFor();
        assert.equal(await page.locator('#aocStatus').innerHTML(), passing);
    }
    await page.locator('#codeInput').fill("⊂'3'");
    await run(page);
    assert.match(await page.locator('#aocStatus').textContent(), /Expected 3; result did not match/);
});

test('mismatch output preserves boxed-array layout and scrolls within its panel', async t => {
    const { page } = await openEditor(t);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#aocData').fill('row-a\nrow-b\n\nrow-c\n');
    await page.locator('#aocExpected1').fill('5899');
    await page.locator('#codeInput').fill('3‿40⥊↕120');
    const actual = await run(page);
    assert.ok(actual.includes('\n'), actual);
    assert.equal(await page.locator('.aoc-status-output').textContent(), actual);
    const style = await page.locator('.aoc-status-output').evaluate(el => ({
        whiteSpace: getComputedStyle(el).whiteSpace, overflowX: getComputedStyle(el).overflowX,
        font: getComputedStyle(el).fontFamily, width: el.clientWidth, scrollWidth: el.scrollWidth,
    }));
    assert.equal(style.whiteSpace, 'pre');
    assert.equal(style.overflowX, 'auto');
    assert.ok(style.font.includes('BQN'));
    assert.ok(style.scrollWidth > style.width, 'wide results scroll without wrapping array rows');
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('.aoc-status-output').isVisible(), false);
    assert.match(await page.locator('#aocStatus').textContent(), /See output below/);
    await page.locator('#aocMinimize').click();
    assert.equal(await page.locator('.aoc-status-output').isVisible(), true);
});

test('AoC data and output are excluded from shared links and execution logs', async t => {
    const { page, requests } = await openEditor(t);
    await page.evaluate(() => { ArrayBoxConfig.APL_RUNTIME = 'server'; });
    await page.locator('#aocData').fill('private-puzzle-input\n');
    await run(page);
    await page.locator('#codeInput').focus();
    await page.keyboard.press('Control+l');
    await page.waitForFunction(() => document.getElementById('permalinkFeedback')?.textContent);
    const logs = requests.filter(request => request.path.endsWith('/log'));
    assert.ok(logs.length);
    assert.ok(logs.every(request => request.body.code === '≠lines'));
    const share = requests.find(request => request.path.endsWith('/p'));
    assert.ok(share);
    assert.deepEqual(share.body, { lang: 'bqn', code: '≠lines' });
    assert.ok(!JSON.stringify(requests).includes('private-puzzle-input'));
    await page.locator('#languageButton').click();
    await page.locator('.dropdown-item[data-lang="apl"]').click();
    assert.equal(await page.locator('#codeInput').textContent(), '≢lines',
        await page.evaluate(() => localStorage.getItem('arraybox.aoc.v1')));
    const aplRequest = page.waitForRequest(request => request.url().endsWith('/eval'));
    await page.locator('#aocRun').click();
    await aplRequest;
    const apl = requests.find(request => request.path.endsWith('/eval'));
    assert.deepEqual(apl.body, { code: '≢lines', input: 'private-puzzle-input\n' },
        'The APL proxy logs only code; data travels in a separate field');
});

test('Uiua formatting updates only the solution and binds Input and Lines', async t => {
    const { page } = await openEditor(t, 'uiua');
    await page.locator('#aocData').fill('one\n\nthree\n');
    await page.locator('#codeInput').fill('len Lines');
    assert.equal(await run(page), '3');
    assert.equal(await page.locator('#codeInput').textContent(), '⧻ Lines');
    assert.ok(!(await page.locator('#codeInput').textContent()).includes('Input ←'));
});

const executable = [process.env.ARRAYBOX_DYALOG,
    ...(process.env.PATH || '').split(path.delimiter).map(dir => path.join(dir, 'dyalog')),
    '/opt/mdyalog/21.0/64/unicode/mapl', '/opt/mdyalog/20.0/64/unicode/mapl', path.join(homedir(), 'dyalog/mapl')
].find(candidate => candidate && existsSync(candidate));

test('Dyalog receives input and lines through the direct runner and Safe3', {
    skip: executable ? false : 'Set ARRAYBOX_DYALOG to test the local Dyalog installation',
}, async () => {
    const { aocPrelude } = await import('../src/aoc-input.js');
    const safe3 = path.resolve(ROOT, 'docker/Safe3.dyalog').replaceAll("'", "''");
    const code = aocPrelude('apl', ' ab\n\nc\n') + '≢lines';
    const result = spawnSync(executable, ['-b'], {
        input: `⎕FIX 'file://${safe3}'\n⎕←{${code.trim().split('\n').join(' ⋄ ')}}⍬\n⎕←Safe3.Exec '${code.replaceAll("'", "''").replaceAll('\n', ' ⋄ ')}'\n)OFF\n`,
        encoding: 'utf8', timeout: 15000,
        env: { ...process.env, DYALOG_NETCORE: '0', ENABLE_CEF: '0', DYALOG_NOPOPUPS: '1' },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.stdout.trim().split(/\r?\n/), ['3', '3'], result.stderr);
});

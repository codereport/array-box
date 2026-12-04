const assert = require('node:assert/strict');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
let browser;

before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function openEditor(t, language) {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    t.after(() => page.close());
    // Serve the real app locally; documentation does not need interpreter runtimes.
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN || url.pathname.startsWith('/wasm/')) {
            await route.abort();
            return;
        }
        const file = url.pathname === '/' ? '/index.html' : url.pathname;
        await route.fulfill({ path: path.join(ROOT, file) }).catch(() =>
            route.fulfill({ status: 404, body: '' }));
    });
    await page.goto(`${ORIGIN}/?lang=${language}`);
    await page.locator('#languageButton.startup-spinning').waitFor();
    await page.keyboard.press('Space');
    await page.locator('#languageButton.startup-spinning').waitFor({ state: 'hidden' });
    await page.waitForFunction(lang =>
        document.getElementById('codeInput').classList.contains(lang), language);
    return page;
}

async function setCodeAndCaret(page, text, language, offset) {
    await page.evaluate(async ({ text, language, offset }) => {
        const { highlightCode } = await import('/src/syntax.js');
        const input = document.getElementById('codeInput');
        input.innerHTML = highlightCode(text, language);
        input.focus();
        const walker = document.createTreeWalker(input, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (offset <= node.length) {
                window.getSelection().setPosition(node, offset);
                return;
            }
            offset -= node.length;
        }
    }, { text, language, offset });
}

async function expectDocs(page, glyph) {
    await page.keyboard.press('F1');
    const tooltip = page.locator('#f1DocTooltip.show');
    await tooltip.waitFor();
    try {
        assert.equal(await tooltip.locator('.f1-doc-tooltip-glyph').textContent(), glyph);
    } finally {
        await page.keyboard.press('Escape');
    }
    assert.equal(await tooltip.count(), 0);
}

test('F1 prefers a highlighted glyph in either selection direction', async t => {
    const page = await openEditor(t, 'apl');
    const text = "F ← (⊃∘⌽+⍥⍎⊃)⎕D∘∩\nF 'Hello2Worl3d4!'";
    const start = text.indexOf('∘');

    for (const direction of ['left', 'right']) {
        await t.test(`APL glyph selected to the ${direction}`, async () => {
            await setCodeAndCaret(page, text, 'apl', start + (direction === 'left' ? 1 : 0));
            await page.keyboard.press(direction === 'left' ? 'Shift+ArrowLeft' : 'Shift+ArrowRight');
            assert.equal(await page.evaluate(() => window.getSelection().toString()), '∘');
            await expectDocs(page, '∘');
        });
    }
});

test('F1 preserves lookup at a collapsed caret and at the end of input', async t => {
    const page = await openEditor(t, 'apl');
    await setCodeAndCaret(page, '∘⌽', 'apl', 1);
    await expectDocs(page, '⌽');
    await setCodeAndCaret(page, '∘⌽', 'apl', 2);
    await expectDocs(page, '⌽');
});

test('F1 prefers selected J primitives over adjacent tokens', async t => {
    const page = await openEditor(t, 'j');
    for (const glyph of [':', 'i.', '{::']) {
        await t.test(`selected ${glyph}`, async () => {
            await setCodeAndCaret(page, `<${glyph}+`, 'j', 1 + glyph.length);
            for (let i = 0; i < glyph.length; i++) {
                await page.keyboard.press('Shift+ArrowLeft');
            }
            assert.equal(await page.evaluate(() => window.getSelection().toString()), glyph);
            await expectDocs(page, glyph);
        });
    }
});

async function openGlyphDocs(page, language, glyph) {
    await setCodeAndCaret(page, glyph, language, 0);
    await page.keyboard.press('F1');
    const tooltip = page.locator('#f1DocTooltip.show');
    await tooltip.waitFor();
    return tooltip;
}

test('TinyAPL F1 puts monadic overloads first for every documented glyph', async t => {
    const { tinyaplGlyphDocs } = await import('../src/tinyapl-docs.js');
    const page = await openEditor(t, 'tinyapl');

    for (const [glyph, doc] of Object.entries(tinyaplGlyphDocs)) {
        if (!doc.overloads?.some(o => o.valence === 'monad') ||
            !doc.overloads.some(o => o.valence === 'dyad')) continue;

        const tooltip = await openGlyphDocs(page, 'tinyapl', glyph);
        const names = await tooltip.locator('.f1-doc-tooltip-section-title > span:first-child').allTextContents();
        const monads = doc.overloads.filter(o => o.valence === 'monad').map(o => o.name);
        const ambivalent = doc.overloads.filter(o => o.valence === 'ambivalent').map(o => o.name);
        const dyads = doc.overloads.filter(o => o.valence === 'dyad').map(o => o.name);
        assert.deepEqual(names, [...monads, ...ambivalent, ...dyads], glyph);
        await page.keyboard.press('Escape');
    }
});

test('F1 labels function forms in every language except Uiua using right-aligned badges', async t => {
    for (const language of ['apl', 'bqn', 'j', 'kap', 'tinyapl']) {
        await t.test(language, async t => {
            const page = await openEditor(t, language);
            const tooltip = await openGlyphDocs(page, language, '+');
            const badges = tooltip.locator('.f1-doc-tooltip-valence');
            assert.deepEqual(await badges.allTextContents(), ['Monadic', 'Dyadic']);

            await page.evaluate(() => document.fonts.ready);
            const positions = await tooltip.evaluate(el => {
                const headerBadge = el.querySelector('.f1-doc-tooltip-header .f1-doc-tooltip-type');
                const style = getComputedStyle(headerBadge);
                return [...el.querySelectorAll('.f1-doc-tooltip-valence')].map(badge => {
                    const rect = badge.getBoundingClientRect();
                    const title = badge.previousElementSibling.getBoundingClientRect();
                    const badgeStyle = getComputedStyle(badge);
                    return {
                        rightAligned: Math.abs(rect.right - headerBadge.getBoundingClientRect().right) < 1,
                        besideName: rect.left > title.right && rect.top < title.bottom && rect.bottom > title.top,
                        sameStyle: ['backgroundColor', 'color', 'fontFamily', 'fontSize', 'fontWeight',
                            'borderRadius', 'padding', 'letterSpacing', 'textTransform']
                            .every(key => badgeStyle[key] === style[key]),
                    };
                });
            });
            for (const position of positions) {
                assert.deepEqual(position, { rightAligned: true, besideName: true, sameStyle: true });
            }
            assert.equal(await tooltip.locator('.f1-doc-tooltip-header .f1-doc-tooltip-type').textContent(),
                language === 'j' ? 'verb' : 'function');
        });
    }
});

test('TinyAPL F1 labels single and optional argument forms accurately', async t => {
    const page = await openEditor(t, 'tinyapl');
    for (const [glyph, labels] of [
        ['⍎', ['Monadic']],
        ['<', ['Dyadic']],
        ['⍱', ['Dyadic']],
        ['⊢', ['Monadic / Dyadic']],
        ['⍉', ['Monadic', 'Monadic / Dyadic']],
        ['⍬', []],
    ]) {
        const tooltip = await openGlyphDocs(page, 'tinyapl', glyph);
        assert.deepEqual(await tooltip.locator('.f1-doc-tooltip-valence').allTextContents(), labels, glyph);
        await page.keyboard.press('Escape');
    }
});

test('F1 keeps Uiua and non-function help free of function valence badges', async t => {
    for (const [language, glyph] of [['uiua', '+'], ['apl', '∘'], ['bqn', '¨'], ['j', '@'], ['kap', '⍨'], ['tinyapl', '¨']]) {
        await t.test(`${language} ${glyph}`, async t => {
            const page = await openEditor(t, language);
            const tooltip = await openGlyphDocs(page, language, glyph);
            assert.equal(await tooltip.locator('.f1-doc-tooltip-valence').count(), 0);
        });
    }
});

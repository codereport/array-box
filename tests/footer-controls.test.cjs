const assert = require('node:assert/strict');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function openEditor(t, options = {}) {
    const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
    page.setDefaultTimeout(5000);
    t.after(() => page.close());
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN || url.pathname.startsWith('/wasm/')) return route.abort();
        await route.fulfill({ path: path.join(ROOT, url.pathname === '/' ? '/index.html' : url.pathname) })
            .catch(() => route.fulfill({ status: 404, body: '' }));
    });
    await page.goto(`${ORIGIN}/?lang=apl`);
    await page.locator('#languageButton.startup-spinning').waitFor();
    await page.keyboard.press('Space');
    await page.locator('#languageButton.startup-spinning').waitFor({ state: 'hidden' });
    await page.locator('#aocPanel').waitFor({ state: 'attached' });
    return page;
}

async function dispatchShortcut(page, selector, modifiers) {
    return page.locator(selector).evaluate((target, modifiers) => {
        const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...modifiers });
        target.dispatchEvent(event);
        return event.defaultPrevented;
    }, modifiers);
}

test('help uses Ctrl+Shift+H from the editor, keyboard, search, and AoC inputs', async t => {
    const page = await openEditor(t);
    await page.locator('#codeInput').fill('1+2');
    for (const modifiers of [
        { key: 'h', ctrlKey: true },
        { key: 'H', ctrlKey: true, shiftKey: true, altKey: true },
        { key: 'H', ctrlKey: true, shiftKey: true, isComposing: true },
    ]) {
        assert.equal(await dispatchShortcut(page, '#codeInput', modifiers), false);
        assert.equal(await page.locator('#helpScreen').isVisible(), false);
    }
    await page.keyboard.press('Control+Shift+h');
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
    assert.equal(await page.locator('#helpToggle').getAttribute('aria-pressed'), 'true');
    await dispatchShortcut(page, 'body', { key: 'H', ctrlKey: true, shiftKey: true, repeat: true });
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#helpToggle').getAttribute('aria-pressed'), 'false');

    for (const search of [false, true]) {
        await page.keyboard.press('Control+k');
        if (search) await page.keyboard.press('s');
        const selector = search ? '.array-keyboard-search-input' : 'body';
        assert.equal(await dispatchShortcut(page, selector, { key: 'h', ctrlKey: true }), false);
        assert.equal(await page.locator('#visualKeyboard').isVisible(), true);
        await page.keyboard.press('Control+Shift+h');
        assert.equal(await page.locator('#visualKeyboard').isVisible(), false);
        assert.equal(await page.locator('#helpScreen').isVisible(), true);
        assert.equal(await page.locator('#keyboardToggle').getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('Control+Shift+h');
        assert.equal(await page.locator('#helpScreen').isVisible(), false);
    }
    assert.equal(await page.locator('#codeInput').textContent(), '1+2');
    await page.keyboard.press('Control+Shift+a');
    await page.locator('#aocData').focus();
    await page.keyboard.press('Control+Shift+h');
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
});

test('footer buttons persist and switch panels using clicks and native button keys', async t => {
    const page = await openEditor(t);
    await page.clock.install();
    await page.clock.fastForward(11000);
    assert.equal(await page.locator('#keyboardToggle').isVisible(), true);
    assert.equal(await page.locator('#helpToggle').isVisible(), true);
    await page.locator('#keyboardToggle').click();
    assert.equal(await page.locator('#visualKeyboard').isVisible(), true);
    assert.equal(await page.locator('#keyboardToggle').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#visualKeyboard').isVisible(), false);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#visualKeyboard').isVisible(), true);
    await page.locator('#helpToggle').click();
    assert.equal(await page.locator('#visualKeyboard').isVisible(), false);
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
    await page.locator('#keyboardToggle').click();
    assert.equal(await page.locator('#helpScreen').isVisible(), false);
    assert.equal(await page.locator('#helpToggle').getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#keyboardToggle').getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('Control+p');
    await page.locator('#helpToggle').click();
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
    assert.equal(await page.locator('#dropdown.show').count(), 0);
    await page.locator('#helpToggle').click();
    assert.equal(await page.locator('#helpScreen').isVisible(), false);
});

test('zen hides every footer control, preserves editing undo, and restores with Ctrl+Z', async t => {
    const page = await openEditor(t);
    const footer = page.locator('#appFooter');
    await page.locator('#zenToggle').click();
    assert.equal(await footer.isVisible(), false);
    assert.equal(await page.locator('.bug-report').isVisible(), false);
    await dispatchShortcut(page, 'body', { key: 'z', ctrlKey: true, repeat: true });
    assert.equal(await footer.isVisible(), false);
    await page.keyboard.press('Control+k');
    assert.equal(await page.locator('#visualKeyboard').isVisible(), true);
    await page.keyboard.press('Control+Shift+h');
    assert.equal(await page.locator('#helpScreen').isVisible(), true);
    assert.equal(await footer.isVisible(), false);
    await page.keyboard.press('Control+z');
    assert.equal(await footer.isVisible(), true);
    await page.keyboard.press('Escape');
    await page.locator('#codeInput').fill('1+2');
    assert.equal(await dispatchShortcut(page, '#codeInput', { key: 'z', ctrlKey: true }), false);
    assert.equal(await footer.isVisible(), true);
    await page.keyboard.press('Control+Shift+a');
    await page.locator('#aocData').fill('example');
    await page.keyboard.type('X');
    await page.keyboard.press('Control+z');
    assert.equal(await page.locator('#aocData').inputValue(), 'example');
    assert.equal(await footer.isVisible(), true);
    await page.locator('#zenToggle').focus();
    await page.keyboard.press('Control+z');
    assert.equal(await footer.isVisible(), false);
    await page.keyboard.press('Control+z');
    assert.equal(await footer.isVisible(), true);
});

test('bottom controls fit desktop and narrow viewports and remain clickable above help', async t => {
    const page = await openEditor(t);
    for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 640 }]) {
        await page.setViewportSize(viewport);
        await page.evaluate(() => document.fonts.ready);
        const controls = await page.locator('#appFooter button, #appFooter a').evaluateAll(elements =>
            elements.map(element => {
                const rect = element.getBoundingClientRect();
                return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
                    clickable: element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)) };
            }));
        for (const rect of controls) {
            assert.ok(rect.left >= 0 && rect.right <= viewport.width, JSON.stringify(rect));
            assert.ok(rect.top > viewport.height - 150 && rect.bottom <= viewport.height);
            assert.equal(rect.clickable, true);
        }
        await page.locator('#helpToggle').click();
        await page.locator('#helpToggle').click();
        assert.equal(await page.locator('#helpScreen').isVisible(), false);
    }
});

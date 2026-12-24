const assert = require('node:assert/strict');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'http://arraybox.test';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

for (const { name, hash, reducedMotion, failImage } of [
    { name: 'ordinary links', hash: '', reducedMotion: 'no-preference', failImage: false },
    { name: 'permalinks with reduced motion', hash: '#test1', reducedMotion: 'reduce', failImage: false },
    { name: 'links with an unavailable image', hash: '', reducedMotion: 'no-preference', failImage: true },
]) {
    test(`${name} apply zen and finish loading the background before the startup wheel`, { timeout: 15000 }, async t => {
        const page = await browser.newPage({ reducedMotion });
        page.setDefaultTimeout(10000);
        let releaseImage;
        const imageGate = new Promise(resolve => { releaseImage = resolve; });
        let imageRequested;
        const imageStarted = new Promise(resolve => { imageRequested = resolve; });
        t.after(async () => { releaseImage(); await page.close(); });
        await page.addInitScript(() => {
            window.startupView = null;
            window.wallpaperFades = [];
            const animate = Element.prototype.animate;
            Element.prototype.animate = function(...args) {
                if (this.matches('.matrix-wallpaper')) window.wallpaperFades.push(this.dataset.scene);
                return animate.apply(this, args);
            };
            // Capture the first frame of the wheel, before the test can skip it.
            new MutationObserver(() => {
                if (window.startupView || !document.querySelector('#languageButton.startup-spinning')) return;
                const photo = document.querySelector('.matrix-wallpaper');
                window.startupView = {
                    zen: document.body.classList.contains('zen-mode'),
                    footerHidden: document.getElementById('appFooter').hidden,
                    scene: document.body.dataset.matrixScene,
                    imageLoaded: Boolean(photo?.querySelector('img').naturalWidth),
                    opacity: photo ? Number(getComputedStyle(photo).opacity) : 0,
                };
            }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
        });
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.origin !== ORIGIN) {
                return route.fulfill({ json: url.pathname.endsWith('/p/test1')
                    ? { success: true, lang: 'apl', code: '1+2' } : { ok: true } });
            }
            if (url.pathname === '/assets/yosemite-violet.jpg') {
                imageRequested();
                await imageGate;
                if (failImage) return route.abort();
            }
            if (url.pathname.startsWith('/wasm/')) return route.abort();
            await route.fulfill({ path: path.join(ROOT, url.pathname === '/' ? '/index.html' : url.pathname) })
                .catch(() => route.fulfill({ status: 404, body: '' }));
        });
        await page.goto(`${ORIGIN}/?zen=1&bg=yosemite${hash}`, { waitUntil: 'domcontentloaded' });
        await imageStarted;
        assert.equal(await page.locator('#appFooter').isVisible(), false, 'zen applies while the image is still loading');
        assert.equal(await page.evaluate(() => window.startupView), null, 'the wheel waits for the slow image');
        releaseImage();
        await page.waitForFunction(() => window.startupView);
        assert.deepEqual(await page.evaluate(() => window.startupView), {
            zen: true, footerHidden: true, scene: 'yosemite', imageLoaded: !failImage, opacity: 1,
        });
        assert.deepEqual(await page.evaluate(() => window.wallpaperFades), [], 'the initial background appears without fading');
        await page.keyboard.press('Space');
        await page.locator('#languageButton.startup-spinning').waitFor({ state: 'hidden' });
        if (reducedMotion === 'no-preference' && !failImage) {
            await page.keyboard.press('Control+Shift+m');
            await page.waitForFunction(() => window.wallpaperFades.length > 0);
            assert.deepEqual(await page.evaluate(() => window.wallpaperFades), ['personal-lakeside'], 'switching backgrounds still fades');
        }
    });
}

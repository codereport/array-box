const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { checkDashboardServices, checkLocalService, checkPublicBackend, extractBackendUrl } = require('../servers/health-checks.cjs');

const BACKEND_URL = 'https://new-tunnel.trycloudflare.com';
const PUBLIC_CONFIG = 'https://arraybox.dev/config.js';
const METRICS = `${BACKEND_URL}/api/log/health`;
const PERMALINK = 'http://127.0.0.1:8084/health';
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, text: async () => body });
const healthy = () => response(JSON.stringify({ status: 'ok' }));

async function withLocalConfig(callback) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arraybox-health-'));
    const localConfigPath = path.join(dir, 'config.js');
    fs.writeFileSync(localConfigPath, `const ArrayBoxConfig = { BACKEND_URL: '${BACKEND_URL}' };`);
    try { return await callback(localConfigPath); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function fetchRoutes(overrides = {}, requests = []) {
    return async (url, options) => {
        requests.push(url);
        if (overrides[url]) return overrides[url](options);
        if (url === PUBLIC_CONFIG) return response(`const ArrayBoxConfig = { BACKEND_URL: '${BACKEND_URL}' };`);
        if ([METRICS, PERMALINK].includes(url)) return healthy();
        throw new Error(`Unexpected service: ${url}`);
    };
}

test('extractBackendUrl ignores later commented examples', () => {
    assert.equal(extractBackendUrl("const ArrayBoxConfig = { BACKEND_URL: null, // BACKEND_URL: 'https://example.com'\n};"), null);
});
test('local check does not treat an HTTP 404 response as healthy', async () => {
    const result = await checkLocalService({ name: 'Permalink', port: 8084, fetchImpl: async () => response('not found', 404) });
    assert.equal(result.status, 'down');
    assert.match(result.detail, /HTTP 404/);
});
test('public check fails when config.js was changed locally but not published', () => withLocalConfig(async localConfigPath => {
    const result = await checkPublicBackend({ localConfigPath, fetchImpl: fetchRoutes({
        [PUBLIC_CONFIG]: () => response("const ArrayBoxConfig = { BACKEND_URL: 'https://old-tunnel.trycloudflare.com' };")
    }) });
    assert.equal(result.status, 'down');
    assert.match(result.detail, /Published config.js is stale/);
}));
test('dashboard checks only optional backend services, with no interpreter server', () => withLocalConfig(async localConfigPath => {
    const requests = [];
    const result = await checkDashboardServices({ localConfigPath, fetchImpl: fetchRoutes({}, requests) });
    assert.deepEqual(Object.keys(result).sort(), ['permalink', 'site']);
    assert.equal(result.site.status, 'up');
    assert.equal(result.permalink.status, 'up');
    assert.deepEqual(requests.sort(), [PUBLIC_CONFIG, METRICS, PERMALINK].sort());
}));
test('dashboard reports a disconnected public tunnel while the local permalink server stays up', () => withLocalConfig(async localConfigPath => {
    const result = await checkDashboardServices({ localConfigPath, fetchImpl: fetchRoutes({ [METRICS]: () => response('error code: 1033', 530) }) });
    assert.equal(result.site.status, 'down');
    assert.match(result.site.detail, /metrics: HTTP 530/);
    assert.equal(result.permalink.status, 'up');
}));
test('dashboard restores the site after the metrics route recovers', () => withLocalConfig(async localConfigPath => {
    let offline = true;
    const options = { localConfigPath, fetchImpl: fetchRoutes({ [METRICS]: () => { if (offline) throw new TypeError('fetch failed'); return healthy(); } }) };
    assert.equal((await checkDashboardServices(options)).site.status, 'down');
    offline = false;
    assert.equal((await checkDashboardServices(options)).site.status, 'up');
}));
test('public check fails for missing metrics even when published config matches', () => withLocalConfig(async localConfigPath => {
    const result = await checkPublicBackend({ localConfigPath, fetchImpl: fetchRoutes({ [METRICS]: () => response('not found', 404) }) });
    assert.equal(result.status, 'down');
    assert.match(result.detail, /metrics: HTTP 404/);
}));
test('dashboard reports unavailable published configuration', () => withLocalConfig(async localConfigPath => {
    const result = await checkDashboardServices({ localConfigPath, fetchImpl: fetchRoutes({ [PUBLIC_CONFIG]: () => { throw new TypeError('fetch failed'); } }) });
    assert.equal(result.site.status, 'down');
    assert.match(result.site.detail, /Could not read the published config.js/);
    assert.equal(result.permalink.status, 'up');
}));
test('dashboard times out an unresponsive public metrics route', () => withLocalConfig(async localConfigPath => {
    const result = await checkDashboardServices({ localConfigPath, timeoutMs: 20, fetchImpl: fetchRoutes({
        [METRICS]: ({ signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }))
    }) });
    assert.equal(result.site.status, 'down');
    assert.match(result.site.detail, /timed out after 20ms/);
}));
test('dashboard reports a failed local permalink server independently of the public site', () => withLocalConfig(async localConfigPath => {
    const result = await checkDashboardServices({ localConfigPath, fetchImpl: fetchRoutes({ [PERMALINK]: () => response('unavailable', 503) }) });
    assert.equal(result.permalink.status, 'down');
    assert.match(result.permalink.detail, /HTTP 503/);
    assert.equal(result.site.status, 'up');
}));

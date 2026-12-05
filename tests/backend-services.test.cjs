const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

test('backend prerequisites pass without system tools or installed interpreters on PATH', () => {
    const result = spawnSync(process.execPath, ['scripts/check-public-prerequisites.cjs'], {
        cwd: ROOT, env: { ...process.env, PATH: '' }, encoding: 'utf8', timeout: 10_000,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Node dependencies/);
});

test('server manager starts only the dashboard, permalink, and metrics services', () => {
    const spawned = [], listeners = [];
    const processStub = { argv: [], stdout: { isTTY: false, write() {} }, on() {} };
    vm.runInNewContext(readFileSync(path.join(ROOT, 'servers/server-manager.cjs'), 'utf8'), {
        __dirname: path.join(ROOT, 'servers'),
        process: processStub, console: { log() {} }, setInterval() {},
        require(name) {
            if (name === 'child_process') return { spawn(command, args) {
                spawned.push({ command, args });
                return Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() });
            } };
            if (name === './stats.cjs') return {};
            if (name === 'http') return { createServer() { return { on() {}, listen(port, ready) { listeners.push(port); ready?.(); } }; } };
            return require(name);
        },
    });
    assert.deepEqual(spawned.map(child => path.basename(child.args[0])).sort(), ['dashboard-server.cjs', 'permalink-server.cjs']);
    assert.deepEqual(listeners, [8082]);
});

test('the gateway exposes optional services and rejects interpreter execution requests', () => {
    let handle;
    const server = { listen(port, host, ready) { ready(); }, close() {} };
    vm.runInNewContext(readFileSync(path.join(ROOT, 'servers/api-gateway.cjs'), 'utf8'), {
        process: { argv: [], on() {} }, console: { log() {} },
        require(name) {
            if (name === 'http') return { createServer(callback) { handle = callback; return server; } };
            return require(name);
        },
    });
    function request(url) {
        const response = { setHeader() {}, writeHead(status) { this.status = status; }, end(body) { this.body = JSON.parse(body); } };
        handle({ url, method: 'GET', headers: {} }, response);
        return response;
    }
    const health = request('/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body.services.sort(), ['image', 'log', 'permalink']);
    assert.equal(request('/api/apl/eval').status, 404);
    assert.equal(request('/eval').status, 404);
});

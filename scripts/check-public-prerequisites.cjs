// Optional public services need Node dependencies, not language interpreters.
const { existsSync } = require('node:fs');
const path = require('node:path');

const repoDir = path.resolve(__dirname, '..');
const failures = [];
for (const file of [
    'servers/server-manager.cjs', 'servers/api-gateway.cjs',
    'servers/dashboard-server.cjs', 'servers/permalink-server.cjs',
    'servers/stats.cjs', 'servers/health-checks.cjs'
]) {
    if (!existsSync(path.join(repoDir, file))) failures.push(`Missing ArrayBox file: ${file}`);
}
for (const dependency of ['satori', '@resvg/resvg-js']) {
    try { require(dependency); }
    catch { failures.push(`Missing or unavailable dependency ${dependency}. Run npm install.`); }
}
if (failures.length) {
    for (const failure of failures) console.error(`ERROR: ${failure}`);
    process.exit(1);
}
console.log('Node dependencies for metrics, permalinks, and the dashboard passed.');

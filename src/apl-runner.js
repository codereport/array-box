import { inputLines } from './aoc-input.js';

const FILES = '/home/user/files';

// Find whole top-level statements without changing quoted text or inserting a
// result assignment inside a multiline dfn. Source goes through a file rather
// than RIDE's terminal input, which has an approximately 830-character limit.
export function aplStatements(code) {
    const statements = [];
    let text = '', quoted = false, comment = false, depth = 0;
    const flush = () => { if (text.trim()) statements.push(text.trim()); text = ''; };
    for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        if (comment && ch !== '\n') continue;
        if (ch === '\n') comment = false;
        if (!quoted && ch === '⍝') { comment = true; continue; }
        if (ch === "'") {
            text += ch;
            if (quoted && code[i + 1] === "'") { text += code[++i]; continue; }
            quoted = !quoted;
            continue;
        }
        if (!quoted) {
            if (ch === '{' || ch === '(' || ch === '[') depth++;
            if (ch === '}' || ch === ')' || ch === ']') depth--;
            if ((ch === '\n' || ch === '⋄') && depth === 0) { flush(); continue; }
        }
        text += ch;
    }
    flush();
    return statements;
}

export function aplProgram(code, inputPath) {
    const statements = aplStatements(code.replace(/\r\n?/g, '\n'));
    if (!statements.length) return null;
    const last = statements.pop();
    return [
        '∇ Run;ArrayBox∆data',
        ...(inputPath ? [
            `ArrayBox∆data←⎕JSON⊃⎕NGET'${FILES}${inputPath}'0`,
            'input←ArrayBox∆data.input',
            'lines←ArrayBox∆data.lines',
        ] : []),
        ...statements,
        `ArrayBox∆result←${last}`,
        "IsFunction←⊃3 4∊⍨⌊⎕NC'ArrayBox∆result'",
        ...(/^⎕\s*←/.test(last) ? [] : [
            ':If ~IsFunction',
            '⎕←ArrayBox∆result',
            ':EndIf',
        ]),
        '∇',
    ].join('\n');
}

async function bootDyalog(onStatus) {
    if (!globalThis.crossOriginIsolated) {
        throw new Error('Browser APL needs cross-origin isolation. Reload the page, or serve it with COOP/COEP headers.');
    }
    if (!WebAssembly.Suspending) {
        throw new Error('Browser APL needs WebAssembly JSPI. Use a current Chrome, Edge, Firefox or Safari.');
    }
    const base = new URL('../wasm/apl/', import.meta.url);
    const [{ createRuntime }, { netSpec, NET_OFF }, { RideSession }, { brotliDecoder }, sdk, brotli] = await Promise.all([
        import('./vendor/ride-dyalog/boot.mjs'),
        import('./vendor/ride-dyalog/guest.mjs'),
        import('./vendor/ride-dyalog/ride-session.mjs'),
        import('./vendor/ride-dyalog/brotli.mjs'),
        import(new URL('sdk/web.mjs', base).href),
        import(new URL('brotli/brotli_dec_wasm.js', base).href),
    ]).catch(() => {
        throw new Error('Browser APL files could not be loaded. Run npm run setup:apl and include wasm/apl/ when publishing.');
    });
    const response = await fetch(new URL('manifest.json', base), { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error('Browser APL files are missing. Run npm run setup:apl.');
    const manifest = await response.json();
    const assets = Object.fromEntries(Object.entries(manifest).map(([key, path]) => [key, new URL(path, base).href]));
    const files = new sdk.MemoryFs();
    const runtime = createRuntime({
        sdk, assets, files, net: netSpec(NET_OFF), onStatus,
        decompress: brotliDecoder(brotli.default().then(() => brotli)),
    });
    let session;
    try {
        const version = await deadline((async () => {
            session = new RideSession(await runtime.connect());
            const version = await session.ready;
            // User code and its result display run inside the generated Run
            // function, so session-only boxing would leave nested arrays bare.
            await session.execute(']boxing on -s=min -trains=tree -fns=on');
            await session.execute('⎕IO←1 ⋄ ⎕ML←1 ⋄ ⎕PW←32767');
            return version;
        })(), 300_000, 'Dyalog took too long to start. Please run again.', () => { void runtime.stop().catch(() => {}); });
        return { files, session, version, stop: () => runtime.stop() };
    } catch (error) {
        await runtime.stop().catch(() => {});
        throw error;
    }
}

function deadline(promise, ms, message, cancel = () => {}) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => {
        timer = setTimeout(() => { cancel(); reject(new Error(message)); }, ms);
    })]).finally(() => clearTimeout(timer));
}

export function createAplRunner({ boot = bootDyalog, timeoutMs = 10_000, onStatus = () => {} } = {}) {
    let runtime, loading, error, sequence = 0, queue = Promise.resolve();
    const show = (state, detail) => onStatus({ state, detail });
    async function reset() {
        const old = runtime;
        runtime = undefined;
        loading = undefined;
        await old?.stop().catch(() => {});
    }
    async function load() {
        if (runtime) return true;
        if (!loading) {
            error = undefined;
            show('loading');
            loading = boot(onStatus).then(value => {
                runtime = value;
                show('ready');
                return true;
            }).catch(reason => {
                error = reason;
                loading = undefined;
                show('failed', reason.message);
                return false;
            });
        }
        return loading;
    }
    async function evaluate(code, input) {
        const id = ++sequence;
        const programPath = `/program-${id}.aplf`;
        const inputPath = `/input-${id}.json`;
        const source = aplStatements(code.replace(/\r\n?/g, '\n')).at(-1);
        const program = aplProgram(code, input != null ? inputPath : null);
        if (!program) return { success: true, output: '' };
        if (!await load()) return { success: false, output: error.message };
        const current = runtime;
        // Unique paths also bypass Linux's cached 9p file attributes between runs.
        current.files.writeFile(programPath, program);
        if (input != null) current.files.writeFile(inputPath, JSON.stringify({ input, lines: inputLines(input) }));
        try {
            return await deadline((async () => {
                // Each run gets a new namespace, matching the hosted runner. Trapping
                // both compilation and execution keeps errors out of the debugger.
                const stdout = await current.session.execute(
                    `#.ArrayBox←⎕NS⍬ ⋄ #.ArrayBox.Success←1 ⋄ #.ArrayBox.IsFunction←0 ⋄ ` +
                    `:Trap 0 ⋄ ArrayBox∆fixed←#.ArrayBox.⎕FX⊃⎕NGET'${FILES}${programPath}'1 ⋄ ` +
                    `:If 0=#.ArrayBox.⎕NC'Run' ⋄ ⎕SIGNAL 2 ⋄ :EndIf ⋄ ` +
                    `#.ArrayBox.Run ⋄ :Else ⋄ #.ArrayBox.Success←0 ⋄ ` +
                    `⎕←⎕DMX.EM,((0<≢⎕DMX.Message)/': '),⎕DMX.Message ⋄ :EndTrap`);
                const metadata = JSON.parse((await current.session.execute('⎕JSON #.ArrayBox.(Success IsFunction)')).trim());
                const success = metadata[0] === 1;
                const isAplFunction = metadata[1] === 1;
                // Display a returned function separately from user-written ⎕←
                // output. Ordinary values keep the usual two-request path.
                const text = success && isAplFunction && !/^⎕\s*←/.test(source)
                    ? await current.session.execute('⎕←#.ArrayBox.ArrayBox∆result') : '';
                const normalize = value => value.replace(/\r\n?/g, '\n');
                return {
                    success, output: normalize(stdout + text).trimEnd(), isAplFunction,
                    ...(isAplFunction && /[┌┐└┘─│]/.test(text) ? {
                        aplFunctionTree: { source, text: normalize(text).trimEnd(), stdout: normalize(stdout) },
                    } : {}),
                };
            })(), timeoutMs, 'APL execution timed out. The interpreter was stopped; run again to restart it.');
        } catch (reason) {
            error = reason;
            await reset();
            show('failed', reason.message);
            return { success: false, output: reason.message };
        } finally {
            current.files.rm(programPath, { force: true });
            current.files.rm(inputPath, { force: true });
        }
    }
    return {
        load,
        eval(code, input) {
            const result = queue.then(() => evaluate(code, input));
            queue = result.catch(() => {});
            return result;
        },
        isReady: () => Boolean(runtime),
        getError: () => error,
        version: () => runtime?.version,
        reset,
    };
}

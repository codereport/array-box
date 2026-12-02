import { aocNames, inputLines } from './aoc-input.js';

const STORAGE_KEY = 'arraybox.aoc.v1';
const blankPuzzle = () => ({ example: '', full: '', expected: {}, code: {} });

export function installAocMode({ host, getCode, setCode, getLanguage, run, onChange, onResize = () => {} }) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { /* Storage may be unavailable. */ }
    const now = new Date();
    const state = {
        enabled: false, minimized: false, year: now.getFullYear(), day: 1, part: '1', dataset: 'example', puzzles: {},
        ...saved,
    };
    state.year = Math.max(2015, Math.min(now.getFullYear(), Number(state.year) || now.getFullYear()));
    state.day = Math.max(1, Math.min(25, Number(state.day) || 1));
    state.part = state.part === '2' ? '2' : '1';
    state.dataset = state.dataset === 'full' ? 'full' : 'example';
    state.minimized = state.minimized === true;
    if (!state.puzzles || typeof state.puzzles !== 'object') state.puzzles = {};
    const query = new URLSearchParams(location.search);
    // Shared code opens without the reader's remembered private dataset.
    state.enabled = !location.hash && !window.PERMALINK_CODE &&
        (query.has('aoc') ? query.get('aoc') === '1' : state.enabled === true);
    let normalCode = getCode();
    let busy = false;
    let restored = false;
    let revision = 0;
    let saveTimer;
    const panel = document.createElement('section');
    panel.id = 'aocPanel';
    panel.className = 'aoc-panel';
    panel.setAttribute('aria-label', 'Advent of Code workspace');
    panel.innerHTML = `
        <div class="aoc-heading">
            <strong>Advent of Code</strong><span id="aocPuzzleSummary"></span>
            <div class="aoc-part-controls" role="group" aria-label="Puzzle part and expected example answers">
                <div class="aoc-part-option">
                    <button id="aocPart1" class="aoc-part-button" data-part="1" aria-label="Part 1" aria-pressed="true">P1</button>
                    <input id="aocExpected1" class="aoc-expected" data-expected-part="1" type="text" aria-label="Part 1 expected example answer" title="Part 1 expected example answer" placeholder="Answer" autocomplete="off">
                </div>
                <div class="aoc-part-option">
                    <button id="aocPart2" class="aoc-part-button" data-part="2" aria-label="Part 2" aria-pressed="false">P2</button>
                    <input id="aocExpected2" class="aoc-expected" data-expected-part="2" type="text" aria-label="Part 2 expected example answer" title="Part 2 expected example answer" placeholder="Answer" autocomplete="off">
                </div>
            </div>
            <button id="aocMinimize" class="aoc-text-button" aria-expanded="true" aria-controls="aocDataset aocPuzzleControls">Minimize</button>
        </div>
        <div class="aoc-puzzle-controls aoc-setup" id="aocPuzzleControls">
            <label>Year<select id="aocYear" aria-label="Puzzle year"></select></label>
            <label>Day<select id="aocDay" aria-label="Puzzle day"></select></label>
            <a id="aocPuzzleLink" target="_blank" rel="noopener noreferrer">Open puzzle</a>
            <a id="aocInputLink" target="_blank" rel="noopener noreferrer">Get full input</a>
        </div>
        <div class="aoc-tabs" role="tablist" aria-label="Input dataset">
            <button id="aocExampleTab" role="tab" aria-controls="aocDataset" data-dataset="example">Example input</button>
            <button id="aocFullTab" role="tab" aria-controls="aocDataset" data-dataset="full">Full input</button>
        </div>
        <div id="aocDataset" class="aoc-setup" role="tabpanel">
            <label class="aoc-sr-only" for="aocData">Puzzle input</label>
            <textarea id="aocData" spellcheck="false" wrap="off" placeholder="Paste the example from the puzzle here…"></textarea>
        </div>
        <div class="aoc-data-footer aoc-setup"><span id="aocSize"></span><label class="aoc-upload">Import .txt<input id="aocFile" type="file" accept=".txt,text/plain"></label></div>
        <div class="aoc-run-controls">
            <button id="aocRun" class="aoc-primary">Run example</button>
        </div>
        <div class="aoc-binding aoc-setup"><span id="aocBinding"></span><button id="aocStarter">Use starter</button></div>
        <p class="aoc-storage aoc-setup" id="aocStorage">Saved in this browser. Inputs are excluded from shared links.</p>
        <div id="aocStatus" class="aoc-status" role="status" aria-live="polite"></div>`;
    host.prepend(panel);
    const $ = id => panel.querySelector('#' + id);
    const data = $('aocData');
    const expected = { '1': $('aocExpected1'), '2': $('aocExpected2') };
    const status = $('aocStatus');
    const year = $('aocYear');
    const day = $('aocDay');
    for (let value = now.getFullYear(); value >= 2015; value--) year.add(new Option(value, value));
    for (let value = 1; value <= 25; value++) day.add(new Option(value, value));

    function puzzle() {
        const key = `${state.year}/${state.day}`;
        const value = state.puzzles[key] ||= blankPuzzle();
        value.expected ||= {};
        value.code ||= {};
        return value;
    }
    const codeKey = () => `${state.part}:${getLanguage()}`;
    function save() {
        clearTimeout(saveTimer);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
        catch { $('aocStorage').textContent = 'Browser storage is unavailable or full. Keep a copy before closing this tab.'; }
    }
    function rememberCode() {
        if (state.enabled && restored) puzzle().code[codeKey()] = getCode();
    }
    function invalidate() {
        revision++;
        status.textContent = '';
        status.className = 'aoc-status';
        onChange();
    }
    function updateSize() {
        $('aocSize').textContent = `${inputLines(data.value).length.toLocaleString()} lines · ${data.value.length.toLocaleString()} characters`;
    }
    function render() {
        panel.hidden = !state.enabled;
        panel.classList.toggle('aoc-minimized', state.minimized);
        panel.dataset.language = getLanguage();
        $('aocMinimize').textContent = state.minimized ? 'Edit inputs' : 'Minimize';
        $('aocMinimize').setAttribute('aria-expanded', String(!state.minimized));
        $('aocPuzzleSummary').textContent = `${state.year} · Day ${state.day}`;
        document.body.classList.toggle('aoc-mode', state.enabled);
        document.body.classList.toggle('aoc-compact', state.enabled && state.minimized);
        year.value = String(state.year);
        day.value = String(state.day);
        panel.querySelectorAll('[data-part]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.part === state.part));
        });
        const base = `https://adventofcode.com/${state.year}/day/${state.day}`;
        $('aocPuzzleLink').href = base + (state.part === '2' ? '#part2' : '');
        $('aocInputLink').href = base + '/input';
        data.value = puzzle()[state.dataset] || '';
        data.placeholder = state.dataset === 'example' ? 'Paste the example from the puzzle here…' : 'Paste your full puzzle input here…';
        $('aocDataset').setAttribute('aria-labelledby', state.dataset === 'example' ? 'aocExampleTab' : 'aocFullTab');
        panel.querySelectorAll('[data-dataset]').forEach(tab => {
            const selected = tab.dataset.dataset === state.dataset;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });
        for (const part of ['1', '2']) expected[part].value = puzzle().expected[part] ?? '';
        $('aocRun').textContent = state.dataset === 'example' ? 'Run example' : 'Run full input';
        const names = aocNames(getLanguage());
        $('aocBinding').textContent = `${names.input}: raw text · ${names.lines}: lines (keeps blank lines; drops the final line terminator)`;
        updateSize();
    }
    function loadCode() {
        setCode(puzzle().code[codeKey()] ?? aocNames(getLanguage()).starter);
    }
    function toggle() {
        rememberCode();
        state.enabled = !state.enabled;
        if (state.enabled) { normalCode = getCode(); loadCode(); }
        else setCode(normalCode);
        invalidate(); render(); save();
        onResize();
    }
    $('aocMinimize').addEventListener('click', () => {
        state.minimized = !state.minimized;
        render(); save(); onResize();
    });
    for (const [select, key] of [[year, 'year'], [day, 'day']]) {
        select.addEventListener('change', () => {
            rememberCode();
            state[key] = Number(select.value);
            loadCode(); invalidate(); render(); save();
        });
    }
    panel.querySelectorAll('[data-part]').forEach(button => {
        button.addEventListener('click', () => {
            if (state.part === button.dataset.part) return;
            rememberCode();
            state.part = button.dataset.part;
            loadCode(); invalidate(); render(); save();
        });
    });
    panel.querySelectorAll('[data-dataset]').forEach(tab => {
        tab.addEventListener('click', () => {
            state.dataset = tab.dataset.dataset;
            invalidate(); render(); save();
        });
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const other = panel.querySelector(`[data-dataset="${state.dataset === 'example' ? 'full' : 'example'}"]`);
            other.click(); other.focus();
        });
    });
    data.addEventListener('input', () => {
        puzzle()[state.dataset] = data.value;
        invalidate(); updateSize();
        clearTimeout(saveTimer); saveTimer = setTimeout(save, 250);
    });
    for (const [part, input] of Object.entries(expected)) {
        input.addEventListener('input', () => {
            puzzle().expected[part] = input.value;
            if (state.part === part && state.dataset === 'example') status.textContent = '';
            clearTimeout(saveTimer); saveTimer = setTimeout(save, 250);
        });
    }
    $('aocFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        const version = revision;
        try {
            const text = await file.text();
            if (revision !== version) return;
            data.value = text;
            data.dispatchEvent(new Event('input', { bubbles: true }));
            save();
        } catch { status.textContent = 'Could not read this file. You can paste its contents instead.'; }
        finally { event.target.value = ''; }
    });
    $('aocStarter').addEventListener('click', () => {
        setCode(aocNames(getLanguage()).starter);
        rememberCode(); invalidate(); save();
    });
    $('aocRun').addEventListener('click', () => run());
    panel.addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); run(); }
    });
    window.addEventListener('pagehide', () => { rememberCode(); save(); });
    render();
    return {
        toggle,
        get enabled() { return state.enabled; },
        get input() { return state.enabled ? data.value : undefined; },
        get revision() { return revision; },
        restore() { if (state.enabled) loadCode(); restored = true; render(); },
        beforeLanguageChange() { rememberCode(); save(); },
        languageChanged() { if (state.enabled && restored) { loadCode(); invalidate(); } render(); },
        codeChanged() {
            if (!state.enabled) return;
            revision++;
            rememberCode();
            status.textContent = '';
            clearTimeout(saveTimer); saveTimer = setTimeout(save, 250);
        },
        begin() {
            if (!state.enabled) return;
            if (busy) return false;
            busy = true;
            $('aocRun').disabled = true;
            status.className = 'aoc-status';
            status.textContent = `Running ${state.dataset === 'example' ? 'example' : 'full input'}…`;
            rememberCode(); save();
            return revision;
        },
        finish(result, version) {
            busy = false;
            $('aocRun').disabled = false;
            if (!state.enabled || version !== revision) return;
            const answer = state.dataset === 'example' ? expected[state.part].value.trim() : '';
            const actual = (result.output || '').trim();
            const matches = result.success && (!answer || actual === answer);
            status.className = `aoc-status ${matches ? 'aoc-pass' : 'aoc-fail'}`;
            status.textContent = !result.success ? 'Execution failed. See the error below.'
                : !answer ? 'Finished. Result below.' : matches ? '✓ Example matches the expected answer.' : '';
            if (result.success && answer && !matches) {
                const summary = document.createElement('div');
                summary.className = 'aoc-mismatch-summary';
                summary.textContent = `Expected ${answer}; result did not match. See output below.`;
                const label = document.createElement('div');
                label.className = 'aoc-actual-label';
                label.textContent = 'Actual result';
                const value = document.createElement('pre');
                value.className = 'aoc-status-output';
                value.textContent = result.output || '(empty output)';
                status.append(summary, label, value);
            }
        },
    };
}

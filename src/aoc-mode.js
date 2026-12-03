import { aocNames, inputLines } from './aoc-input.js';

const STORAGE_KEY = 'arraybox.aoc.v1';
const blankPuzzle = () => ({ example: '', full: '', expected: {}, code: {} });

export function installAocMode({ host, getCode, setCode, getLanguage, run, onChange, onResize = () => {} }) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { /* Storage may be unavailable. */ }
    const now = new Date();
    const query = new URLSearchParams(location.search);
    const hasPermalink = Boolean(location.hash || window.PERMALINK_CODE);
    const sharedWorkspace = hasPermalink || (query.get('aoc') === '1' &&
        ['year', 'day', 'part'].some(key => query.has(key)));
    const state = {
        enabled: false, minimized: false, year: now.getFullYear(), day: 1, part: '1', dataset: 'example', puzzles: {},
        ...saved,
    };
    // Open shared work separately from the reader's saved code and private inputs.
    if (sharedWorkspace) Object.assign(state, {
        year: now.getFullYear(), day: 1, part: '1', dataset: 'example', minimized: true, puzzles: {},
    });
    state.enabled = query.has('aoc') ? query.get('aoc') === '1' : !hasPermalink && state.enabled === true;
    if (state.enabled) {
        for (const key of ['year', 'day', 'part']) {
            if (query.has(key)) state[key] = query.get(key);
        }
    }
    state.year = Math.max(2015, Math.min(now.getFullYear(), Math.trunc(Number(state.year)) || now.getFullYear()));
    state.day = Math.max(1, Math.min(25, Math.trunc(Number(state.day)) || 1));
    state.part = state.part === '2' ? '2' : '1';
    state.dataset = state.dataset === 'full' ? 'full' : 'example';
    state.minimized = state.minimized === true;
    if (!state.puzzles || typeof state.puzzles !== 'object') state.puzzles = {};
    let normalCode = getCode();
    let busy = false;
    let restored = false;
    let revision = 0;
    let saveTimer;
    let lastCheck;
    const panel = document.createElement('section');
    panel.id = 'aocPanel';
    panel.className = 'aoc-panel';
    panel.setAttribute('aria-label', 'Advent of Code workspace');
    panel.innerHTML = `
        <div class="aoc-heading">
            <strong>Advent of Code</strong><span id="aocPuzzleSummary"></span>
            <div class="aoc-part-controls" role="group" aria-label="Puzzle part and expected example answers">
                <div class="aoc-part-option">
                    <button id="aocPart1" class="aoc-part-button" data-part="1" aria-label="Part 1" aria-pressed="true" aria-keyshortcuts="Control+ArrowLeft" title="Part 1 (Ctrl+Left)">P1</button>
                    <input id="aocExpected1" class="aoc-expected" data-expected-part="1" type="text" aria-label="Part 1 expected example answer" title="Part 1 expected example answer" placeholder="Answer" autocomplete="off">
                </div>
                <div class="aoc-part-option">
                    <button id="aocPart2" class="aoc-part-button" data-part="2" aria-label="Part 2" aria-pressed="false" aria-keyshortcuts="Control+ArrowRight" title="Part 2 (Ctrl+Right)">P2</button>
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
    if (sharedWorkspace) $('aocStorage').textContent = 'Shared workspace. Changes stay in this tab; your saved puzzles are unchanged.';
    for (let value = now.getFullYear(); value >= 2015; value--) year.add(new Option(value, value));
    for (let value = 1; value <= 25; value++) day.add(new Option(value, value));

    function puzzle() {
        const key = `${state.year}/${state.day}`;
        const value = state.puzzles[key] ||= blankPuzzle();
        value.expected ||= {};
        value.code ||= {};
        return value;
    }
    function save() {
        clearTimeout(saveTimer);
        if (sharedWorkspace) return;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
        catch { $('aocStorage').textContent = 'Browser storage is unavailable or full. Keep a copy before closing this tab.'; }
    }
    function rememberCode() {
        if (state.enabled && restored) puzzle().code[getLanguage()] = getCode();
    }
    function invalidate() {
        revision++;
        lastCheck = undefined;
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
        const code = puzzle().code;
        const language = getLanguage();
        // Migrate the selected legacy solution first, retaining both originals.
        code[language] ??= code[`${state.part}:${language}`] ??
            code[`${state.part === '1' ? '2' : '1'}:${language}`] ?? aocNames(language).starter;
        setCode(code[language]);
    }
    function selectPart(part) {
        if (state.part === part) return;
        rememberCode();
        state.part = part;
        invalidate(); render(); save();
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
        button.addEventListener('click', () => selectPart(button.dataset.part));
    });
    document.addEventListener('keydown', event => {
        if (!state.enabled || event.isComposing || event.keyCode === 229 || !event.ctrlKey ||
            event.shiftKey || event.altKey || event.metaKey ||
            !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        selectPart(event.key === 'ArrowLeft' ? '1' : '2');
    }, true);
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
            if (state.part === part && state.dataset === 'example') {
                lastCheck = undefined;
                status.textContent = '';
            }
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
        decorateTree(root) { if (state.enabled && root) decorateTree(root); },
        get enabled() { return state.enabled; },
        get permalinkParams() {
            return state.enabled ? { aoc: '1', year: String(state.year), day: String(state.day), part: state.part } : {};
        },
        get input() { return state.enabled ? data.value : undefined; },
        get revision() { return revision; },
        restore({ code } = {}) {
            if (state.enabled) {
                if (code !== undefined) {
                    puzzle().code[getLanguage()] = code;
                    setCode(code);
                } else loadCode();
            }
            restored = true;
            render();
        },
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
        finish(result, version, { isTrainTree = false } = {}) {
            busy = false;
            $('aocRun').disabled = false;
            if (!state.enabled || version !== revision) return;
            if (isTrainTree) {
                status.className = lastCheck?.className || 'aoc-status';
                status.replaceChildren(...(lastCheck?.nodes || []));
                return;
            }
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
            lastCheck = { className: status.className, nodes: [...status.childNodes] };
        },
    };
}

// Wrap connector characters without changing the tree's text or column widths.
// Gold garlands drape between junctions, with extra ties along longer branches.
function decorateTree(root) {
    const diagram = root.querySelector('.explain-tree-diagram');
    if (diagram) root = diagram;
    const firstTreeRow = diagram ? 0 : 1;
    if (root.querySelector('.aoc-tree-branch')) return;
    const rows = root.textContent.split('\n').map(row => [...row]);
    const connectors = '─┌┐└┘┬┴┼├┤╶╴';
    const garlands = new Map();
    rows.forEach((chars, row) => {
        if (row < firstTreeRow) return;
        let start = null;
        for (let column = 0; column <= chars.length; column++) {
            if (column < chars.length && connectors.includes(chars[column])) {
                start ??= column;
                continue;
            }
            if (start == null) continue;
            const ties = [start];
            for (let tie = start + 1; tie < column - 1; tie++) {
                if ('┬┴┼├┤'.includes(chars[tie])) ties.push(tie);
            }
            ties.push(column - 1);
            for (let tie = 1; tie < ties.length; tie++) {
                const width = ties[tie] - ties[tie - 1];
                const count = Math.max(1, Math.round(width / 3));
                for (let scallop = 0; scallop < count; scallop++) {
                    const left = ties[tie - 1] + Math.round(width * scallop / count);
                    const right = ties[tie - 1] + Math.round(width * (scallop + 1) / count);
                    if (right > left) garlands.set(`${row}:${left}`, right - left);
                }
            }
            start = null;
        }
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let row = 0, column = 0, ornament = 0;
    const colors = ['#ffffff', '#ff4d5a', '#50e080'];
    for (const node of nodes) {
        const fragment = document.createDocumentFragment();
        let text = '';
        for (const char of node.textContent) {
            if (row >= firstTreeRow && connectors.includes(char)) {
                if (text) fragment.append(text);
                text = '';
                const branch = document.createElement('span');
                branch.className = 'aoc-tree-branch aoc-tree-light';
                branch.style.setProperty('--aoc-light', colors[ornament % colors.length]);
                branch.style.setProperty('--aoc-delay', `${-(ornament % 7) * 0.37}s`);
                branch.textContent = char;
                const width = garlands.get(`${row}:${column}`);
                if (width) branch.append(createGarland(width));
                fragment.append(branch);
                ornament++;
            } else text += char;
            if (char === '\n') { row++; column = 0; }
            else column++;
        }
        if (text) fragment.append(text);
        node.replaceWith(fragment);
    }
    const backdrop = createTreeBackdrop(rows, connectors, firstTreeRow);
    if (backdrop) {
        root.classList.add('aoc-festive-tree');
        root.prepend(backdrop);
    }
}

// Anchor a symmetric pine on the top node, with identical bough angles.
function createTreeBackdrop(rows, connectors, firstTreeRow) {
    const levels = [];
    const occupied = [];
    rows.forEach((chars, row) => {
        if (row < firstTreeRow) return; // Keep the source expression above the silhouette.
        const columns = chars.flatMap((char, column) => char.trim() ? [column] : []);
        if (!columns.length) return;
        const level = { row, left: columns[0], right: columns.at(-1) + 1 };
        occupied.push(level);
        if (chars.some(char => connectors.includes(char))) levels.push(level);
    });
    if (!levels.length) return null;
    const top = occupied[0], bottom = occupied.at(-1);
    const topGlyphs = rows[top.row].flatMap((char, column) =>
        char.trim() && !'─┌┐└┘┬┴┼├┤╶╴│╷╵'.includes(char) ? [column] : []);
    const junctions = rows[top.row].flatMap((char, column) => '┬┴┼│'.includes(char) ? [column] : []);
    const anchors = topGlyphs.length ? topGlyphs : junctions;
    const axis = anchors.length ? (anchors[0] + anchors.at(-1) + 1) / 2 : (top.left + top.right) / 2;
    const radius = Math.max(...occupied.flatMap(level => [axis - level.left, level.right - axis])) + .65;
    const textWidth = Math.max(...rows.map(row => row.length));
    const tip = { x: axis, y: top.row + .45 };
    const base = bottom.row + .85;
    const tierCount = Math.max(2, Math.min(6, levels.length));
    const stepHeight = (base - tip.y) / tierCount;
    // A constant flare and horizontal notch give every point the same angle.
    const flare = radius / (1 + (tierCount - 1) * .68);
    const notch = flare * .32;
    const left = [], right = [];
    for (let index = 0; index < tierCount; index++) {
        const reach = flare * (1 + index * .68);
        const y = tip.y + (index + 1) * stepHeight;
        left.push([tip.x - reach, y]);
        right.push([tip.x + reach, y]);
        if (index < tierCount - 1) {
            left.push([tip.x - reach + notch, y]);
            right.push([tip.x + reach - notch, y]);
        }
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'aoc-tree-backdrop');
    svg.setAttribute('viewBox', `0 0 ${textWidth} ${rows.length}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const points = [[tip.x, tip.y], ...left, ...right.reverse()];
    for (const [className, d] of [
        ['aoc-tree-trunk', `M${tip.x - .3} ${base}h.6v.32h-.6Z`],
        ['aoc-tree-foliage', `M${points.map(point => point.join(' ')).join('L')}Z`],
    ]) {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('class', className);
        path.setAttribute('d', d);
        svg.append(path);
    }
    return svg;
}

function createGarland(columns) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const width = columns * 60;
    svg.setAttribute('class', 'aoc-tree-tinsel');
    svg.setAttribute('viewBox', `0 0 ${width} 75`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.style.width = `${columns}ch`;
    const fringe = [], sparkle = [];
    const samples = Math.ceil(width / 2);
    for (let index = 0; index <= samples; index++) {
        const t = index / samples;
        const x = width * t, y = 3 + 212 * t * (1 - t);
        const slope = 212 * (1 - 2 * t);
        const length = Math.hypot(width, slope);
        const reach = 3.5 + (index * 7 % 11) / 2;
        const dx = -slope / length * reach, dy = width / length * reach;
        const segment = `M${(x - dx).toFixed(2)} ${(y - dy).toFixed(2)}l${(2 * dx).toFixed(2)} ${(2 * dy).toFixed(2)}`;
        (index % 3 ? fringe : sparkle).push(segment);
    }
    for (const [className, d] of [
        ['aoc-tinsel-cord', `M0 3Q${width / 2} 109 ${width} 3`],
        ['aoc-tinsel-fringe', fringe.join('')],
        ['aoc-tinsel-sparkle', sparkle.join('')],
    ]) {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('class', className);
        path.setAttribute('d', d);
        svg.append(path);
    }
    return svg;
}

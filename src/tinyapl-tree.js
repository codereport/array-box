import { syntaxRules, getSyntaxClass } from './syntax.js';
import { layoutFunctionTree, renderFunctionExplainTree } from './explain-tree.js?v=2';

export const TINYAPL_COMBINATOR_INFO = {
    fork: {
        name: '3-train (fork)',
        monad: '⦅F⋄G⋄H⦆ y ≡ (F y) G (H y)',
        dyad: 'x ⦅F⋄G⋄H⦆ y ≡ (x F y) G (x H y)',
    },
    atop: {
        name: '2-train (atop)',
        monad: '⦅F⋄G⦆ y ≡ F (G y)',
        dyad: 'x ⦅F⋄G⦆ y ≡ F (x G y)',
    },
    'atop-left-array': {
        name: '2-train (left binding)',
        monad: '⦅a⋄G⦆ y ≡ a G y',
        dyad: null,
    },
    'atop-right-array': {
        name: '2-train (right binding)',
        monad: '⦅F⋄b⦆ y ≡ y F b',
        dyad: null,
    },
    'atop-arrays': {
        name: '2-train (constant)',
        monad: '⦅a⋄b⦆ y ≡ a',
        dyad: 'x ⦅a⋄b⦆ y ≡ a',
    },
    partial: {
        name: 'Left argument binding',
        monad: '(a F) y ≡ a F y',
        dyad: null,
    },
    'fork-left-array': {
        name: '3-train (left array)',
        monad: '⦅a⋄G⋄H⦆ y ≡ a G (H y)',
        dyad: 'x ⦅a⋄G⋄H⦆ y ≡ a G (x H y)',
    },
    'fork-right-array': {
        name: '3-train (right array)',
        monad: '⦅F⋄G⋄c⦆ y ≡ (F y) G c',
        dyad: 'x ⦅F⋄G⋄c⦆ y ≡ (x F y) G c',
    },
    'fork-arrays': {
        name: '3-train (constant)',
        monad: '⦅a⋄G⋄c⦆ y ≡ a G c',
        dyad: 'x ⦅a⋄G⋄c⦆ y ≡ a G c',
    },
    'fork-constant': {
        name: '3-train (constant middle tine)',
        monad: '⦅F⋄b⋄H⦆ y ≡ b (outer tines are ignored)',
        dyad: 'x ⦅F⋄b⋄H⦆ y ≡ b (outer tines are ignored)',
    },
    '1-mod': {
        name: 'Adverb application',
        monad: '(F A) y',
        dyad: 'x (F A) y',
    },
    '2-mod': {
        name: 'Conjunction application',
        monad: '(F C G) y',
        dyad: 'x (F C G) y',
    },
};

const RULES = syntaxRules.tinyapl;
const FUNCTIONS = new Set(RULES.functions);
const MODIFIERS = new Set([...RULES.monadic, ...RULES.dyadic]);
const CONSTANTS = new Set(RULES.constants);
const PAIRS = { '(': ')', '⦅': '⦆', '{': '}', '⟨': '⟩', '⟪': '⟫', '⦋': '⦌' };

// Parse the interpreter's representation, never an unevaluated editor selection.
// Derived functions parenthesize their operands and trains separate their tines
// with diamonds. Unknown syntax must fall back intact instead of drawing a
// plausible but incomplete tree.
function parseRepresentation(representation) {
    const chars = [...representation];
    let pos = 0;
    const skip = () => { while (/\s/.test(chars[pos] ?? '') && pos < chars.length) pos++; };
    const leaf = (text, kind = 'function', css = 'syntax-function') => ({ type: 'func', text, kind, css });

    function quoted() {
        const start = pos;
        const quote = chars[pos++];
        while (pos < chars.length) {
            const ch = chars[pos++];
            if (ch === '⍘') { pos++; continue; }
            if (ch === quote) return chars.slice(start, pos).join('');
        }
        throw new Error('Unclosed literal');
    }

    function opaque() {
        const start = pos;
        const stack = [PAIRS[chars[pos++]]];
        while (pos < chars.length && stack.length) {
            const ch = chars[pos];
            if (ch === '"' || ch === "'") { quoted(); continue; }
            if (PAIRS[ch]) stack.push(PAIRS[ch]);
            else if (ch === stack.at(-1)) stack.pop();
            pos++;
        }
        if (stack.length) throw new Error('Unclosed operand');
        const text = chars.slice(start, pos).join('');
        if (text.includes('\n')) throw new Error('Multiline operand');
        return leaf(text, chars[start] === '{' ? 'function' : 'array',
            chars[start] === '{' ? null : 'syntax-number');
    }

    function train(tines) {
        if (!tines.length || tines.some(tine => tine && !['function', 'array'].includes(tine.kind))) {
            throw new Error('Unsupported train tines');
        }
        function build(ts) {
            if (ts.length === 1 && ts[0]) return ts[0];
            if (ts.length === 2 && ts.every(Boolean)) {
                return { type: 'atop', f: ts[0], g: ts[1], kind: 'function' };
            }
            if (ts.length < 3) throw new Error('Incomplete train');
            const offset = ts.length % 2 === 0 ? 1 : 2;
            const rest = build(ts.slice(offset));
            if (offset === 1) {
                if (!ts[0]) throw new Error('Empty atop');
                return { type: 'atop', f: ts[0], g: rest, kind: 'function' };
            }
            if (!ts[1]) throw new Error('Missing middle tine');
            return ts[0] ? { type: 'fork', f: ts[0], g: ts[1], h: rest, kind: 'function' }
                : { type: 'atop', f: ts[1], g: rest, kind: 'function' };
        }
        return { ...build(tines), trainTines: tines };
    }

    function primary(depth) {
        skip();
        if (depth > 50) throw new Error('Function tree is too deep');
        const ch = chars[pos];
        if (ch === '(') {
            pos++;
            const node = expression(depth + 1);
            skip();
            if (chars[pos++] !== ')') throw new Error('Unclosed group');
            return node;
        }
        if (ch === '⦅') {
            pos++;
            const tines = [];
            for (;;) {
                skip();
                if (chars[pos] === '⦆') { pos++; break; }
                if (pos >= chars.length) throw new Error('Unclosed train');
                tines.push(chars[pos] === '⋄' ? null : expression(depth + 1));
                skip();
                if (chars[pos] === '⋄') { pos++; continue; }
                if (chars[pos] !== '⦆') throw new Error('Missing train separator');
            }
            return train(tines);
        }
        if (ch === '"' || ch === "'") return leaf(quoted(), 'array', 'syntax-string');
        if (PAIRS[ch]) return opaque();
        const remaining = chars.slice(pos).join('');
        const number = remaining.match(RULES.numberPattern);
        if (number) {
            pos += [...number[0]].length;
            return leaf(number[0], 'array', 'syntax-number');
        }
        if (CONSTANTS.has(ch)) { pos++; return leaf(ch, 'array', 'syntax-number'); }
        if (FUNCTIONS.has(ch)) { pos++; return leaf(ch); }
        const identifier = remaining.match(/^(?:⎕)?[\p{L}_∆⍙][\p{L}\p{N}_∆⍙]*(?:→[\p{L}_∆⍙][\p{L}\p{N}_∆⍙]*)*/u);
        if (identifier && !MODIFIERS.has(ch)) {
            if (identifier[0].startsWith('_')) throw new Error('Modifier train');
            pos += [...identifier[0]].length;
            // TinyAPL's function display drops string delimiters. A lowercase
            // operand cannot name a function (including the final component of
            // a qualified name), so restore it as a quoted string before layout.
            const name = identifier[0].split('→').at(-1).replace(/^⎕/, '');
            if (/^\p{Ll}/u.test(name)) return leaf(`'${identifier[0]}'`, 'array', 'syntax-string');
            return { ...leaf(identifier[0]), named: true };
        }
        throw new Error('Unsupported function representation');
    }

    function expression(depth = 0) {
        let node = primary(depth);
        for (;;) {
            skip();
            const glyph = chars[pos];
            if (!MODIFIERS.has(glyph)) break;
            pos++;
            const modifier = leaf(glyph, 'modifier', getSyntaxClass(glyph, 'tinyapl'));
            skip();
            // TinyAPL also has modifiers with both arities, including ⍨ and ∙.
            // The canonical representation wraps every right operand in ().
            if (chars[pos] === '(') {
                node = { type: '2-mod', left: node, modifier, right: primary(depth + 1), kind: 'function' };
            } else {
                node = { type: '1-mod', operand: node, modifier, kind: 'function' };
            }
        }
        // PartialFunction is shown as (array)function, e.g. (0)(+)/.
        // The argument binds to the complete function on the right, including
        // its modifiers: this is 0 (+/) y, rather than a reduction of (0+).
        if (node.kind === 'array' && pos < chars.length && ![')', '⋄', '⦆'].includes(chars[pos])) {
            const fn = expression(depth + 1);
            if (fn.kind !== 'function') throw new Error('Invalid partial application');
            return { type: 'atop', f: node, g: fn, kind: 'function', partial: true };
        }
        return node;
    }

    const root = expression();
    skip();
    if (pos !== chars.length) throw new Error('Unparsed function representation');
    return root;
}

/** Return a serializable tree only for an actual, fully understood function value. */
export function formatTinyaplFunctionTree(value) {
    if (value?.type !== 'function' || typeof value.repr !== 'string' || value.repr.length > 16000) return null;
    try {
        const root = parseRepresentation(value.repr);
        if (root.type === 'func') return null;
        const chars = [];
        const classes = [];
        const append = text => chars.push(...text);
        const edgeCharacter = (node, last = false) => {
            if (!node) return '·';
            if (node.partial) return last ? ')' : '(';
            if (node.trainTines) return last ? '⦆' : '⦅';
            if (node.type === 'func') return [...node.text].at(last ? -1 : 0);
            if (!last) return edgeCharacter(node.operand ?? node.left);
            if (node.type === '1-mod') return edgeCharacter(node.modifier, true);
            return !node.right.trainTines && node.right.type !== 'func' ? ')'
                : edgeCharacter(node.right, true);
        };
        const identifierChar = ch => /[\p{L}\p{N}_∆⍙]/u.test(ch);
        function emitOperand(node) {
            if (node.partial) append('(');
            emit(node);
            if (node.partial) append(')');
        }
        function emit(node) {
            const start = chars.length;
            if (node.trainTines) {
                append('⦅');
                // Adjacent names would merge into one identifier in a compact train.
                node.trainTines.forEach((tine, i) => {
                    if (i && identifierChar(edgeCharacter(node.trainTines[i - 1], true)) &&
                        identifierChar(edgeCharacter(tine))) append('⋄');
                    if (tine) emitOperand(tine);
                    else append('·');
                });
                append('⦆');
            } else if (node.type === 'func') {
                node.cols = [...node.text].map((ch, i) => {
                    const col = chars.length + i;
                    classes[col] = node.css ?? getSyntaxClass(ch, 'tinyapl');
                    return col;
                });
                append(node.text);
            } else if (node.type === '1-mod') {
                emitOperand(node.operand);
                emit(node.modifier);
            } else if (node.type === '2-mod') {
                emitOperand(node.left);
                emit(node.modifier);
                const wrap = !node.right.trainTines && node.right.type !== 'func';
                if (wrap) append('(');
                emit(node.right);
                if (wrap) append(')');
            } else if (node.partial) {
                emit(node.f);
                emitOperand(node.g);
            }
            node.label = chars.slice(start).join('');
        }
        emit(root);

        const groups = [];
        function collect(node, depth = 0) {
            if (node.type === 'func') return node.cols;
            const children = node.type === '1-mod' ? [['operand', node.operand], ['modifier', node.modifier]]
                : node.type === '2-mod' ? [['left', node.left], ['modifier', node.modifier], ['right', node.right]]
                : node.type === 'atop' ? [['f', node.f], ['g', node.g]]
                : [['f', node.f], ['g', node.g], ['h', node.h]];
            const parts = children.map(([role, child]) => ({ role, cols: collect(child, depth + 1) }));
            const cols = parts.flatMap(part => part.cols);
            // Array tines bind arguments or produce constants. Keep the same
            // diagram geometry, but explain TinyAPL's actual train semantics.
            let combinator = node.type;
            if (node.type === 'atop') {
                if (node.f.kind === 'array') {
                    combinator = node.g.kind === 'array' ? 'atop-arrays' : 'atop-left-array';
                } else if (node.g.kind === 'array') combinator = 'atop-right-array';
            } else if (node.type === 'fork') {
                if (node.g.kind === 'array') combinator = 'fork-constant';
                else if (node.f.kind === 'array') {
                    combinator = node.h.kind === 'array' ? 'fork-arrays' : 'fork-left-array';
                } else if (node.h.kind === 'array') combinator = 'fork-right-array';
            }
            if (node.partial) combinator = 'partial';
            node.id = groups.length;
            node.cols = cols;
            if (node.label === undefined) {
                const tines = children.map(([, child]) => child);
                // Generated subtrains can use compact syntax when it preserves
                // token boundaries, modifier binding, and partial applications.
                const compact = tines.every((tine, i) => !tine.partial && (!i || (
                    !MODIFIERS.has([...tines[i - 1].label].at(-1)) &&
                    !(identifierChar([...tines[i - 1].label].at(-1)) && identifierChar([...tine.label][0]))
                )));
                node.label = `⦅${tines.map(tine => tine.label).join(compact ? '' : '⋄')}⦆`;
            }
            groups.push({ id: groups.length, type: node.type, cols, junctionRow: -depth, parts,
                ...(combinator !== node.type ? { combinator } : {}) });
            return cols;
        }
        collect(root);
        return {
            source: chars.join(''),
            text: layoutFunctionTree(root, [], 0, null, { tighten: true }).lines.join('\n'),
            groups,
            classes,
            // Keep the evaluated structure for the argument-flow prototype.
            // trainTines are presentation aliases of children; omit them so the
            // result stays small and serializable across the WASM/UI boundary.
            root: JSON.parse(JSON.stringify(root, (key, value) => key === 'trainTines' ? undefined : value)),
        };
    } catch {
        return null;
    }
}

export function renderTinyaplExplainTree(tree) {
    const rendered = renderFunctionExplainTree(tree.source, tree.text, tree.groups, 'tinyapl', tree.classes);
    const newline = rendered.html.indexOf('\n');
    // Center the source and diagram independently, including half-column gaps
    // when their widths differ by an odd number of monospace characters.
    // Keep the grid wrapper with its children so cached older renderers can
    // still return their flat source spans without stacking each glyph.
    return { ...rendered, html:
        '<span class="explain-function-tree">' +
        `<span class="explain-tree-source">${rendered.html.slice(0, newline).trimStart()}</span>\n` +
        `<span class="explain-tree-diagram">${rendered.html.slice(newline + 1)}</span></span>` };
}

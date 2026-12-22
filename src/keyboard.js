/**
 * Array Language Keyboard Overlay
 * A reusable visual keyboard component for array programming languages
 * 
 * Usage:
 *   import { ArrayKeyboard } from './keyboard.js';
 *   
 *   const keyboard = new ArrayKeyboard({
 *     keymap: { 'a': '⍺', 'w': '⍵', ... },
 *     language: 'apl',
 *     prefixKey: '`',
 *     fontFamily: "'APL', monospace",
 *     syntaxRules: { functions: [...], monadic: [...], ... },
 *     glyphNames: { '⍺': 'alpha', '⍵': 'omega', ... }  // Optional: for leader line labels
 *   });
 *   
 *   keyboard.toggle();  // Toggle visibility
 *   keyboard.show();    // Show keyboard
 *   keyboard.hide();    // Hide keyboard
 *   keyboard.destroy(); // Remove from DOM
 *   keyboard.toggleNames(); // Toggle leader line labels (press ? when visible)
 */

import { highlightCode, getSyntaxClass } from './syntax.js';

// Re-export documentation for hover tooltips
export { bqnGlyphDocs, bqnDocsMeta, getBqnHoverContent } from './bqn-docs.js';
export { uiuaGlyphDocs, uiuaDocsMeta, getUiuaHoverContent } from './uiua-docs.js';
export { jGlyphDocs, jDocsMeta, getJHoverContent } from './j-docs.js';
export { kapGlyphDocs, kapDocsMeta, getKapHoverContent } from './kap-docs.js';
export { aplGlyphDocs, aplDocsMeta, getAplHoverContent } from './apl-docs.js';
export { tinyaplGlyphDocs, tinyaplDocsMeta, getTinyaplHoverContent } from './tinyapl-docs.js';

// Glyph names for BQN (monadic/dyadic names)
// Based on official BQN documentation (https://mlochbaum.github.io/BQN/doc/primitive.html)
export const bqnGlyphNames = {
    // Arithmetic
    '+': 'conjugate / add',
    '-': 'negate / subtract',
    '×': 'sign / multiply',
    '÷': 'reciprocal / divide',
    '⋆': 'exponential / power',
    '√': 'square root / root',
    '⌊': 'floor / minimum',
    '⌈': 'ceiling / maximum',
    '|': 'absolute value / modulus',
    '¬': 'logical not / span',
    
    // Logic/Comparison
    '∧': 'sort up / logical and',
    '∨': 'sort down / logical or',
    '<': 'enclose / lesser than',
    '>': 'merge / greater than',
    '≠': 'length / not equal to',
    '=': 'rank / equal to',
    '≤': 'lesser than or equal to',
    '≥': 'greater than or equal to',
    '≡': 'depth / match',
    '≢': 'shape / not match',
    
    // Structural
    '⊣': 'identity / left',
    '⊢': 'identity / right',
    '⥊': 'deshape / reshape',
    '∾': 'join / join to',
    '≍': 'solo / couple',
    '⋈': 'enlist / pair',
    '↑': 'prefixes / take',
    '↓': 'suffixes / drop',
    '↕': 'range / windows',
    '«': 'nudge back / shift after',
    '»': 'nudge / shift before',
    '⌽': 'reverse / rotate',
    '⍉': 'transpose / reorder axes',
    '/': 'indices / replicate',
    
    // Selection/Search
    '⊏': 'first cell / select',
    '⊐': 'classify / index of',
    '⊑': 'first / pick',
    '⊒': 'occurrence count / progressive index of',
    '∊': 'mark firsts / member of',
    '⍷': 'deduplicate / find',
    '⊔': 'group indices / group',
    '⍋': 'grade up / bins up',
    '⍒': 'grade down / bins down',
    '!': 'assert / assert with message',
    
    // 1-modifiers (green)
    '˙': 'constant',
    '˜': 'self / swap',
    '˘': 'cells',
    '¨': 'each',
    '⌜': 'table',
    '⁼': 'undo',
    '´': 'fold / fold with initial',
    '˝': 'insert / insert with initial',
    '`': 'scan / scan with initial',
    
    // 2-modifiers (yellow)
    '∘': 'atop / dyadic atop',
    '○': 'atop / over',
    '⊸': 'bind left / before',
    '⟜': 'bind / after',
    '⌾': 'under',
    '⊘': 'valences / dyadic valences',
    '◶': 'choose',
    '⎉': 'rank',
    '⚇': 'depth',
    '⍟': 'repeat',
    '⎊': 'catch',
    
    // Constants/Special
    '∞': 'infinity',
    '¯': 'minus',
    'π': 'pi',
    '←': 'define',
    '⇐': 'export definition / export names',
    '↩': 'change / modify',
    '⋄': 'separator',
    '·': 'nothing',
    '→': 'return',
    
    // System values
    '•': 'system',
    
    // Strand/list
    '⟨': 'begin list',
    '⟩': 'end list',
    '‿': 'strand',
    
    // Syntax elements
    '#': 'comment',
    '@': 'null character',
    '?': 'predicate',
    '.': 'namespace field',
    
    // Special names
    '𝕨': 'left argument',
    '𝕎': 'Left argument (function)',
    '𝕩': 'right argument',
    '𝕏': 'Right argument (function)',
    '𝕤': 'self reference',
    '𝕊': 'current function',
    '𝕗': 'left operand',
    '𝔽': 'modifier left operand',
    '𝕘': 'right operand',
    '𝔾': '2-modifier right operand',
    '𝕣': 'current modifier',
};

// Glyph names for Dyalog APL (monadic/dyadic names)
// Based on official Dyalog terminology from APL Wiki (https://aplwiki.com/wiki/Dyalog_APL)
export const aplGlyphNames = {
    // Arithmetic
    '+': 'conjugate / plus',
    '-': 'negate / minus',
    '×': 'direction / times',
    '÷': 'reciprocal / divide',
    '|': 'magnitude / residue',
    '⌈': 'ceiling / maximum',
    '⌊': 'floor / minimum',
    '*': 'exponential / power',
    '⍟': 'natural log / logarithm',
    '!': 'factorial / binomial',
    '○': 'pi times / circular',
    '?': 'roll / deal',
    '~': 'not / without',
    
    // Logic
    '∧': 'lcm / and',
    '∨': 'gcd / or',
    '⍲': 'nand',
    '⍱': 'nor',
    
    // Comparison
    '<': 'less',
    '>': 'greater',
    '=': 'equal',
    '≠': 'unique mask / not equal',
    '≤': 'less or equal',
    '≥': 'greater or equal',
    '≡': 'depth / match',
    '≢': 'tally / not match',
    
    // Structural
    '⍴': 'shape / reshape',
    ',': 'ravel / catenate',
    '⍪': 'table / catenate first',
    '⌽': 'reverse / rotate',
    '⊖': 'reverse first / rotate first',
    '⍉': 'transpose',
    '↑': 'mix (first) / take',
    '↓': 'split / drop',
    '⊂': 'enclose / partitioned enclose',
    '⊃': 'first / disclose / pick',
    '⊆': 'nest / partition',
    '∊': 'enlist / membership',
    '∩': 'intersection',
    '∪': 'unique / union',
    '⊣': 'same / left',
    '⊢': 'same / right',
    
    // Search/Index
    '⍳': 'index generator / index of',
    '⍸': 'where / interval index',
    '⍋': 'grade up',
    '⍒': 'grade down',
    '⍷': 'find',
    '⌷': 'materialise / index',
    
    // Numeric/Math
    '⊥': 'decode (base)',
    '⊤': 'encode (represent)',
    '⌹': 'matrix inverse / matrix divide',
    
    // Operators/Modifiers
    '/': 'replicate / reduce',
    '\\': 'expand / scan',
    '⌿': 'replicate first / reduce first',
    '⍀': 'expand first / scan first',
    '¨': 'each',
    '⍨': 'commute / constant',
    '∘': 'beside / bind',
    '⍤': 'atop / rank',
    '⍥': 'over',
    '⍣': 'power operator',
    '@': 'at',
    '⌸': 'key',
    '⌺': 'stencil',
    '⍠': 'variant',
    '⌶': 'i-beam',
    '.': 'inner product',
    '⍢': 'structural under',
    
    // I/O & Evaluation
    '⍎': 'execute',
    '⍕': 'format',
    '⎕': 'quad',
    '⍞': 'quote-quad',
    
    // System/Special
    '⍬': 'zilde (empty)',
    '∇': 'del (function)',
    '∆': 'delta',
    '←': 'assign',
    '→': 'branch',
    '⋄': 'statement separator',
    '⍝': 'comment',
    '¯': 'negative / high minus',
    '⍫': 'del tilde',
    '⍛': 'behind',
    '⍙': 'delta underbar',
    '_': 'underscore',
    
    // Syntax elements
    '⍺': 'left argument',
    '⍵': 'right argument',
};

// Glyph names for Kap (monadic/dyadic names)
// Based on official Kap reference (https://codeberg.org/loke/array/src/branch/master/docs/reference.asciidoc)
export const kapGlyphNames = {
    // Scalar/Arithmetic
    '+': 'conjugate / add',
    '-': 'negate / subtract',
    '×': 'angle (signum) / multiply',
    '÷': 'reciprocal / divide',
    '|': 'magnitude / modulo',
    '⌈': 'ceiling / max',
    '⌊': 'floor / min',
    '⋆': 'exponential / power',
    '⍟': 'natural log / log base',
    '!': 'gamma / binomial',
    '√': 'square root / root',
    '~': 'not / without',
    
    // Logic/Comparison
    '<': 'increase rank / less than',
    '>': 'decrease rank / greater than',
    '=': 'classify / equals',
    '≠': 'unique mask / not equals',
    '≤': 'less or equal',
    '≥': 'greater or equal',
    '≡': 'depth / compare equal',
    '≢': 'major axis size / compare not equal',
    '∧': 'sort up / logical and',
    '∨': 'sort down / logical or',
    '⍲': 'nand',
    '⍱': 'nor',
    
    // Structural
    '⍴': 'shape / reshape',
    '⍳': 'index generator / index of',
    '⍸': 'where / interval index',
    ',': 'ravel / concatenate',
    '⍪': 'table / concatenate first',
    '⍮': 'singleton / pair',
    '⌽': 'reverse / rotate',
    '⊖': 'reverse first / rotate first',
    '⍉': 'transpose / transpose by axis',
    '↑': 'take first / take',
    '↓': 'drop first / drop',
    '⊂': 'enclose / partition',
    '⊃': 'disclose (mix) / pick',
    '⊆': 'nest / partitioned enclose',
    '⊇': 'select',
    '⫇': 'group',
    '⌷': 'list to array / index lookup',
    '⊣': 'hide / left',
    '⊢': 'identity / right',
    
    // Selection/Search
    '∪': 'unique / union',
    '∩': 'intersection',
    '∊': 'enlist / member',
    '⍷': 'find',
    '⍋': 'grade up',
    '⍒': 'grade down',
    '⊥': 'decode',
    '⊤': 'encode',
    '?': 'roll / deal',
    '%': 'case',
    
    // Numeric/Math
    '⌹': 'matrix inverse / matrix divide',
    '…': 'range',
    '≬': 'create list',
    
    // Operators/Modifiers
    '/': 'replicate / reduce',
    '\\': 'scan',
    '⌿': 'replicate first / reduce first',
    '⍀': 'scan first',
    '¨': 'each',
    '⍨': 'commute / duplicate',
    '∘': 'compose',
    '⍤': 'rank',
    '⍥': 'over',
    '⍣': 'power operator',
    '⍢': 'structural under',
    '∵': 'derive bitwise',
    '∥': 'parallel',
    '˝': 'inverse',
    '⍰': 'conditional null',
    '«': 'fork (left)',
    '»': 'fork (right)',
    '∙': 'inner product',
    '⌻': 'outer product',
    '⍛': 'inverse compose',
    
    // I/O & Evaluation
    '⍎': 'parse number',
    '⍕': 'format',
    '⎕': 'quad',
    '⍞': 'quote-quad',
    
    // System/Special
    '⍬': 'zilde (empty)',
    '∇': 'function definition',
    'λ': 'lambda',
    '←': 'assign',
    '⇐': 'const assign',
    '→': 'guard',
    '⋄': 'statement sep',
    '⍝': 'comment',
    '⌸': 'key',
    '⍺': 'left arg',
    '⍵': 'right arg',
    '¯': 'negative / high minus',
    '⍫': 'del tilde',
    '⍠': 'variant',
    '⍙': 'delta underbar',
    '_': 'underscore',
    '∆': 'delta',
    '⌶': 'i-beam',
    '○': 'circle',
    
    // Kap-specific
    '⟦': 'open list',
    '⟧': 'close list',
    '⦻': 'circle stile',
    '⍓': 'grade up prefix',
    '⫽': 'double slash / parallel',
    
};

// Glyph names for TinyAPL (monadic/dyadic names)
// Based on https://tinyapl.rubenverg.com/
export const tinyaplGlyphNames = {
    // Arithmetic
    '+': 'conjugate / add',
    '-': 'negate / subtract',
    '×': 'case / multiply / direction',
    '÷': 'reciprocal / divide',
    '*': 'exponential / power',
    '⍟': 'natural logarithm / logarithm',
    '√': 'square root / root',
    '⌊': 'floor / minimum / lowercase',
    '⌈': 'ceiling / maximum / uppercase',
    '⸠': 'round / round to nearest',
    '⌹': 'matrix inverse / matrix divide',
    '!': 'factorial / binomial',
    '|': 'case fold / remainder / magnitude',
    '∨': 'demote / or',
    '∧': 'promote / and',
    '⩓': 'numerator / least common multiple',
    '⩔': 'denominator / greatest common divisor',
    '⍲': 'nand',
    '⍱': 'nor',
    '~': 'not / difference',
    
    // Complex numbers
    '⊕': 'pure imaginary / cartesian',
    '⊗': 'unit polar / polar',
    '∡': 'phase / arctangent',
    'ℜ': 'real part',
    'ℑ': 'imaginary part',
    '⧺': 'increment',
    'ⵧ': 'decrement / span',
    '⊥': 'decode',
    '⊤': 'encode',
    
    // Comparison
    '=': 'equal to',
    '≠': 'nub sieve / not equal to',
    '<': 'less than',
    '≤': 'less than or equal to',
    '≥': 'last cell / greater than or equal to',
    '>': 'first cell / greater than',
    '≡': 'depth / identical',
    '≢': 'tally / not identical',
    '⊲': 'precedes',
    '⊴': 'sort up / precedes or identical',
    '⊵': 'sort down / succeeds or identical',
    '⊳': 'succeeds',
    '≈': 'approximate',
    
    // Set operations
    '∪': 'unique / union',
    '∩': 'intersection',
    '§': 'symmetric difference',
    
    // Property functions
    '⍳': 'index generator / index of',
    '⍸': 'where / interval index',
    '∊': 'enlist / element of',
    '⍷': 'find',
    '⋷': 'mask',
    '⋵': 'histogram / count',
    '⍴': 'shape / reshape',
    'ϼ': 'rank / rerank',
    
    // Array creation
    '?': 'roll / deal',
    '…': 'one range / range',
    '⍮': 'singleton / pair',
    '‥': 'from inverted table / from keys and values',
    '߹': 'from pairs / key-value pair',
    
    // Dictionary
    '∻': 'empty dictionary',
    
    // Manipulation
    '↑': 'mix / take',
    '↓': 'key-value pairs / drop / major cells',
    '⊂': 'enclose / partitioned enclose',
    '⊆': 'nest / partition',
    '⫇': 'group',
    '⍋': 'grade up / sort by up',
    '⍒': 'grade down / sort by down',
    '⌿': 'replicate',
    ',': 'ravel / laminate',
    '⍪': 'join / catenate',
    '⌽': 'reverse / rotate',
    '⍉': 'inverted table / transpose',
    
    // Lookup
    '⊃': 'first / pick / keys',
    '⊇': 'last / from / values',
    '⌷': 'index',
    '⊢': 'right',
    '⊣': 'left',
    
    // Misc
    '⍎': 'execute',
    '⍕': 'format',
    '↗': 'square / raises',
    '⨳': 'raise',
    '⇂': 'minimal',
    '↾': 'maximal',
    '⍬': 'empty vector',
    
    // Operators (1-modifiers)
    '/': 'reduce / fold',
    '\\': 'on prefixes',
    '↟': 'on prefixes / on outfixes',
    '↡': 'on suffixes / on infixes',
    '¨': 'each',
    'ᐵ': 'each left',
    'ᑈ': 'each right',
    'ᑣ': 'boxed',
    'ᑒ': 'on contents',
    '⍣': 'repeat / until',
    '∙': 'alternant / inner product',
    '⊞': 'table',
    '⍤': 'at rank',
    '◡': 'on cells',
    '◠': 'on scalars',
    'ᓗ': 'cells left',
    'ᓚ': 'cells right',
    '⍥': 'at depth',
    '⌓': 'on simple scalars',
    '@': 'at',
    '⌸': 'key / key with vocabulary',
    '⌺': 'on pairs / on infixes',
    '⁖': 'valences',
    '⍢': 'under',
    '∵': 'bitwise',
    '⎊': 'catch',
    '˝': 'inverse',
    '⥼': 'on right',
    '⥽': 'on left',
    '⍦': 'on counts / multisets',
    
    // Combinators (2-modifiers)
    '⍨': 'duplicate / commute / constant',
    '∘': 'bind / atop',
    '⍛': 'reverse bind / reverse atop',
    '⊸': 'left hook',
    '⟜': 'right hook',
    '⸚': 'mirror',
    '«': 'fork left / nudge',
    '»': 'fork right / nudge back',
    '⇾': 'left fork',
    '⇽': 'right fork',
    '⫤': 'ident',
    '⫣': 'lev',
    '⊩': 'dex',
    '○': 'default bind / over',
    '⍜': 'default reverse bind / reverse over',
    '⍫': 'contextual under',
    
    // Syntax
    '←': 'assign',
    '→': 'guard',
    '⍺': 'left argument',
    '⍵': 'right argument',
    '⍶': 'left function operand',
    '⍹': 'right function operand',
    '∇': 'recurse',
    '⋄': 'statement separator',
    ':': 'guard',
    '■': 'early return',
    '⍝': 'comment',
    '⟨': 'array start',
    '⟩': 'array end',
    '⦅': 'train start',
    '⦆': 'train end',
    '⏨': 'exponent notation',
    'ᴊ': 'complex notation',
    '∞': 'infinity',
    '⎕': 'array input / standard output',
    '⍞': 'character input / standard error',
    '⑴': 'origin one',
    '⤺': 'backward',
    '⦃': 'struct start',
    '⦄': 'struct end',
    '⦋': 'bracket left',
    '⦌': 'bracket right',
    'ɛ': 'epsilon (small)',
    '·': 'middle dot',
    '⟃': 'inline comment start',
    '⟄': 'inline comment end',
    '⇇': 'parallel',
    '↚': 'not implies',
    '↩': 'return',
    '⍰': 'ternary then',
    '⍠': 'ternary else / variant',
    '⍘': 'escape',
    '⊏': 'first cell select',
    '⊐': 'index of',
    '⬚': 'fill',
    '¯': 'negative sign',
    '‿': 'strand',
    '∆': 'delta',
    '∠': 'angle',
    '⍙': 'delta underbar',
    // Added from upstream documentation; review placement and labels.
    'µ': 'function mean / power mean',
};

// Glyph names for J (monadic/dyadic names)
// Based on official J documentation (https://code.jsoftware.com/wiki/NuVoc)
export const jGlyphNames = {
    // Verbs - Single character
    '=': 'self-classify / equal',
    '<': 'box / lesser',
    '>': 'open / greater',
    '+': 'conjugate / plus',
    '*': 'signum / times',
    '-': 'negate / minus',
    '%': 'reciprocal / divide',
    '^': 'exponential / power',
    '$': 'shape of / shape',
    '~': 'reflex / passive',
    '|': 'magnitude / residue',
    ',': 'ravel / append',
    ';': 'raze / link',
    '#': 'tally / copy',
    '{': 'catalogue / from',
    '}': 'item amend / amend',
    '[': 'same / left',
    ']': 'same / right',
    '"': 'rank',
    '?': 'roll / deal',
    '!': 'factorial / out of',
    
    // Verb digraphs - Floor/Ceiling/Comparisons
    '<.': 'floor / min',
    '>.': 'ceiling / max',
    '<:': 'decrement / ≤',
    '>:': 'increment / ≥',
    
    // Verb digraphs - Arithmetic extensions
    '+.': 'real/imag / gcd (or)',
    '+:': 'double / not-or',
    '*.': 'length/angle / lcm (and)',
    '*:': 'square / not-and',
    '-.': 'not / less',
    '-:': 'halve / match',
    '%.': 'matrix inverse / matrix divide',
    '%:': 'square root / root',
    
    // Verb digraphs - Power/Log/Shape
    '^.': 'natural log / logarithm',
    '$.': 'sparse',
    '$:': 'self-reference',
    
    // Verb digraphs - Structural
    '|.': 'reverse / rotate',
    '|:': 'transpose / rearrange axes',
    '#.': 'base two / base',
    '#:': 'antibase two / antibase',
    '~.': 'nub',
    '~:': 'nub sieve / not-equal',
    
    // Verb digraphs - Selection
    '{.': 'head / take',
    '}.': 'behead / drop',
    '{:': 'tail',
    '}:': 'curtail',
    '{::': 'map / fetch',
    
    // Verb digraphs - Ravel/Append
    ',.': 'ravel items / stitch',
    ',:': 'itemize / laminate',
    ';.': 'cut',
    ';:': 'words / seq. machine',
    
    // Verb digraphs - Format/Execute
    '".': 'do / numbers',
    '":': 'default format / format',
    
    // Verb digraphs - Random
    '?.': 'roll (fixed seed)',
    '?:': 'deal (fixed seed)',
    
    // Named primitive verbs
    'i.': 'integers / index of',
    'i:': 'steps / index of last',
    'j.': 'imaginary / complex',
    'o.': 'pi times / circle function',
    'p.': 'roots / polynomial',
    'p..': 'poly derivative / poly integral',
    'p:': 'primes',
    'q:': 'prime factors / prime exponents',
    'r.': 'angle / polar',
    'A.': 'anagram index / anagram',
    'C.': 'cycle-direct / permute',
    'e.': 'raze in / member (in)',
    'E.': 'find matches',
    'I.': 'indices / interval index',
    'L.': 'level of',
    's:': 'symbol',
    'u:': 'unicode',
    'x:': 'extended precision',
    
    // Adverbs (1-modifiers)
    '/': 'insert / table',
    '\\': 'prefix / infix',
    '/.': 'oblique / key',
    '\\.': 'suffix / outfix',
    '/:': 'grade up / sort up',
    '\\:': 'grade down / sort down',
    'b.': 'boolean / bitwise',
    'f.': 'fix',
    'M.': 'memo',
    't:': 'weighted taylor',
    
    // Conjunctions (2-modifiers)
    '@': 'atop',
    '&': 'bond / compose',
    '`': 'tie (gerund)',
    ':': 'definition',
    '.': 'determinant / dot product',
    '@.': 'agenda / agent',
    '@:': 'at',
    '&.': 'under (dual)',
    '&:': 'appose',
    '&.:': 'under',
    '`:': 'evoke gerund',
    ':.': 'obverse',
    '::': 'adverse',
    '^:': 'power of verb',
    '!.': 'fit (customize)',
    '!:': 'foreign',
    'd.': 'derivative',
    'D.': 'derivative / secant',
    'D:': 'secant slope',
    'F.': 'fold',
    'F:': 'fold',
    'F..': 'fold',
    'F.:': 'fold',
    'F:.': 'fold',
    'F::': 'fold',
    'H.': 'hypergeometric',
    'L:': 'level at',
    'm.': 'modular arithmetic',
    'S:': 'spread',
    'T.': 'weighted taylor / taylor',
    'Z:': 'fold status / terminate fold',
    't.': 'run as task',
    
    // Constants/Special
    '_': 'negative / infinity',
    '__': 'negative infinity',
    '_.': 'indeterminate',
    '_:': 'constant infinity',
    'a.': 'alphabet',
    'a:': 'ace (boxed empty)',
    
    // Assignment
    '=.': 'is (local)',
    '=:': 'is (global)',
    
    // Comment
    'NB.': 'comment',
    
    // Constant functions
    '0:': 'constant 0',
    '1:': 'constant 1',
    '2:': 'constant 2',
    '3:': 'constant 3',
    '4:': 'constant 4',
    '5:': 'constant 5',
    '6:': 'constant 6',
    '7:': 'constant 7',
    '8:': 'constant 8',
    '9:': 'constant 9',
    '_1:': 'constant -1',
    '_2:': 'constant -2',
    '_9:': 'constant -9',
};

// Glyph names for Uiua (single name per primitive)
export const uiuaGlyphNames = {
    // Arguments - Manipulate function arguments
    '∘': 'identity',
    '◌': 'pop',
    '˙': 'self',
    '˜': 'backward',
    '⊙': 'dip',
    '⋅': 'gap',
    '⟜': 'on',
    '⊸': 'by',
    '⤙': 'with',
    '⤚': 'off',
    '◡': 'below',
    '◠': 'above',
    '∩': 'both',
    '∪': 'reach',
    '⊃': 'fork',
    '⊓': 'bracket',
    
    // Constants
    'η': 'eta',
    'π': 'pi',
    'τ': 'tau',
    '∞': 'infinity',
    
    // Monadic Pervasive
    '¬': 'not',
    '±': 'sign',
    '¯': 'negate',
    '⨪': 'reciprocal',
    '⌵': 'absolute value',
    '√': 'sqrt',
    'ₑ': 'exponential',
    '∿': 'sine',
    '⌊': 'floor',
    '⌈': 'ceiling',
    '⁅': 'round',
    
    // Dyadic Pervasive
    '=': 'equals',
    '≠': 'not equals',
    '<': 'less than',
    '≤': 'less or equal',
    '>': 'greater than',
    '≥': 'greater or equal',
    '+': 'add',
    '-': 'subtract',
    '×': 'multiply',
    '÷': 'divide',
    '◿': 'modulo',
    'ⁿ': 'power',
    '↧': 'minimum',
    '↥': 'maximum',
    '∨': 'or',
    '∠': 'atangent',
    'ℂ': 'complex',
    
    // Monadic Array
    '⧻': 'length',
    '△': 'shape',
    '⇡': 'range',
    '⊢': 'first',
    '⊣': 'last',
    '⇌': 'reverse',
    '♭': 'deshape',
    '¤': 'fix',
    '⋯': 'bits',
    '⍉': 'transpose',
    '⍆': 'sort',
    '⍏': 'rise',
    '⍖': 'fall',
    '⊚': 'where',
    '◴': 'deduplicate',
    '⊛': 'classify',
    '⧆': 'occurrences',
    '□': 'box',
    '⋕': 'parse',
    
    // Dyadic Array
    '≍': 'match',
    '⊟': 'couple',
    '⊂': 'join',
    '⊏': 'select',
    '⊡': 'pick',
    '↯': 'reshape',
    '↙': 'take',
    '↘': 'drop',
    '↻': 'rotate',
    '⤸': 'orient',
    '▽': 'keep',
    '⌕': 'find',
    '∊': 'memberof',
    '⊥': 'base',
    
    // Mapping Modifiers
    '≡': 'rows',
    '⍚': 'inventory',
    '⊞': 'table',
    '⧅': 'tuples',
    '⊕': 'group',
    '⊜': 'partition',
    '⍩': 'case',
    
    // Iterating Modifiers
    '/': 'reduce',
    '∧': 'fold',
    '\\': 'scan',
    '⍥': 'repeat',
    '⍢': 'do',
    
    // Inversion Modifiers
    '⌅': 'obverse',
    '°': 'un',
    '⌝': 'anti',
    '⍜': 'under',
    '⍣': 'try',
    
    // Un (°) Inverse Operations
    '°▽': 'run-length encode (un keep)',
    '°⊚': 'run-length decode (un where)',
    '°⋯': 'decode bits (un bits)',
    '°□': 'unbox (un box)',
    '°⋕': 'format number (un parse)',
    '°⊟': 'uncouple (un couple)',
    '°⊂': 'unjoin (un join)',
    '°△': 'array from shape (un shape)',
    '°♭': 'restore shape (un deshape)',
    '°⍉': 'untranspose (un transpose)',
    '°⇌': 'reverse (un reverse)',
    '°¯': 'negate (un negate)',
    '°¬': 'not (un not)',
    '°√': 'square (un sqrt)',
    '°ₑ': 'natural log (un exponential)',
    '°∿': 'arcsine (un sine)',
    '°⌵': 'magnitude (un absolute value)',
    '°ℂ': 'real/imaginary (un complex)',
    '°⊥': 'from base digits (un base)',
    '°↯': 'unreshape (un reshape)',
    '°⊏': 'unselect (un select)',
    '°⊡': 'unpick (un pick)',
    '°↙': 'untake (un take)',
    '°↘': 'undrop (un drop)',
    '°⇡': 'unrange (un range)',
    '°⧻': 'array of length (un length)',
    '°/': 'unfold (un reduce)',
    '°/×': 'prime factors (un reduce multiply)',
    '°\\': 'unscan (un scan)',
    
    // Anti (⌝) Inverse Operations
    '⌝+': 'subtract from (anti add)',
    '⌝-': 'subtract by (anti subtract)',
    '⌝×': 'divide from (anti multiply)',
    '⌝÷': 'divide by (anti divide)',
    '⌝⊂': 'remove prefix (anti join)',
    '⌝↙': 'drop taken (anti take)',
    '⌝↘': 'take dropped (anti drop)',
    '⌝⊏': 'index of selected (anti select)',
    '⌝⊡': 'index of picked (anti pick)',
    '⌝↯': 'unreshape with (anti reshape)',
    '⌝▽': 'unkeep with (anti keep)',
    
    // Other Modifiers
    '⧋': 'evert',
    '◇': 'content',
    '⬚': 'fill',
    '⨬': 'switch',
    '⍤': 'assert',
    '⚂': 'random',
    '∂': 'derivative',
    '∫': 'integral',
    
    // Syntax
    '‿': 'strand',
    '←': 'binding',
    '↚': 'private binding',
    '~': 'import',
    '|': 'signature',
    '#': 'comment',
    '?': 'args',
    '!': 'assert',
    '``': 'format string',
    '@': 'character',
    '$': 'format/system',
    '⸮': 'recur',
    // Added from upstream documentation; review placement and labels.
    '⨰': 'inner product',
    '𝕍': 'multivector',
    '⨱': 'outer product',
    '⍡': 'pattern',
    '⊨': 'validate',
    // Added from upstream documentation; review placement and labels.
    '⋉': 'indexin',
    '⚇': 'mask',
    '◫': 'stencil',
};

// Default keyboard layout (US QWERTY)
const defaultLayout = [
    { keys: ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='], shifted: ['~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+'] },
    { keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'], shifted: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '{', '}', '|'] },
    { keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"], shifted: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ':', '"'] },
    { keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'], shifted: ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '<', '>', '?'] },
    { keys: [' '], shifted: [' '] }
];

// Default styles (can be overridden)
const defaultStyles = `
.array-keyboard-wrapper {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    transform-origin: center center;
    display: none;
    align-items: center;
    justify-content: center;
    gap: 42px;
    z-index: 10000;
    pointer-events: none;
    overflow: visible;
}

.array-keyboard-wrapper.show {
    display: flex;
}

.array-keyboard-spacer {
    min-height: 90vh;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.array-keyboard-overlay {
    background: #1f2937;
    border: 3px solid #4b5563;
    border-radius: 21px;
    padding: 28px;
    box-shadow: 0 14px 56px rgba(0, 0, 0, 0.4);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    pointer-events: auto;
}

.array-keyboard-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 21px;
    padding-bottom: 14px;
    border-bottom: 2px solid #4b5563;
}

.array-keyboard-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 24px;
    font-variant-ligatures: none;
    color: #e5e7eb;
    opacity: 0.8;
    display: flex;
    align-items: center;
    gap: 14px;
}

.array-keyboard-logo {
    height: 42px;
    width: auto;
    object-fit: contain;
}

.array-keyboard-title-link {
    font-size: 21px;
    color: var(--syntax-function);
    text-decoration: none;
    opacity: 0.6;
    transition: opacity 0.2s;
    margin-left: -4px;
    position: relative;
    top: -11px;
}

.array-keyboard-title-link:hover {
    opacity: 1;
}

.array-keyboard-hint {
    font-family: 'JetBrains Mono', monospace;
    font-size: 21px;
    font-variant-ligatures: none;
    color: #6b7280;
}

.array-keyboard-row {
    display: flex;
    gap: 7px;
    margin-bottom: 7px;
    justify-content: center;
    position: relative;
}

.array-keyboard-key {
    width: 84px;
    height: 84px;
    background: #1f2937;
    border: 2px solid #4b5563;
    border-radius: 11px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    transition: background-color 0.15s, border-color 0.15s;
}

.array-keyboard-key:hover {
    background: #374151;
    border-color: #6b7280;
}

.array-keyboard-key.search-match {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10B981;
}

.array-keyboard-key.nav-selected {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10B981;
}

.array-keyboard-glyph.search-match {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10B981;
}

.array-keyboard-key.space {
    width: 490px;
}

.array-keyboard-symbol {
    font-size: 35px;
    line-height: 1;
    color: var(--syntax-function);
}

.array-keyboard-symbol.empty {
    color: transparent;
}

.array-keyboard-shift-symbol {
    font-size: 21px;
    position: absolute;
    top: 5px;
    left: 7px;
    line-height: 1;
    color: var(--syntax-modifier-monadic);
}

.array-keyboard-shift-symbol.empty {
    color: transparent;
}

.array-keyboard-label {
    font-family: 'JetBrains Mono', monospace;
    font-size: 16px;
    font-variant-ligatures: none;
    color: #6b7280;
    position: absolute;
    bottom: 5px;
    right: 7px;
}

/* Quadrant layout for symbol/number keys with ASCII primitives
 * Layout:
 * ┌─────────────────────┐
 * │ SHIFT+prefix  SHIFT+ASCII │  <- TOP ROW
 * │ prefix        ASCII/label │  <- BOTTOM ROW
 * └─────────────────────┘
 */
.array-keyboard-key.quadrant-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    padding: 0px;
    gap: 0;
}

.array-keyboard-quadrant-glyph {
    display: flex;
    font-size: 30px;
    line-height: 1;
}

/* Quadrant positioning - adjust padding to push glyphs toward center
 * All glyphs start at their outer corners, padding moves them inward
 * - Increase padding = move toward center of key
 * - Decrease padding (toward 0) = move toward corner of key
 */

/* Top-left: shifted prefix symbol (starts at top-left corner) */
.array-keyboard-quadrant-glyph.top-left {
    grid-column: 1;
    grid-row: 1;
    align-items: flex-start;
    justify-content: flex-start;
    padding-top: 11px;      /* increase = move down */
    padding-left: 19px;     /* increase = move right */
}

/* Top-right: shifted ASCII primitive (starts at top-right corner) */
.array-keyboard-quadrant-glyph.top-right {
    grid-column: 2;
    grid-row: 1;
    align-items: flex-start;
    justify-content: flex-end;
    padding-top: 11px;      /* increase = move down */
    padding-right: 16px;    /* increase = move left */
}

/* Bottom-left: unshifted prefix symbol (starts at bottom-left corner) */
.array-keyboard-quadrant-glyph.bottom-left {
    grid-column: 1;
    grid-row: 2;
    align-items: flex-end;
    justify-content: flex-start;
    padding-bottom: 4px;   /* increase = move up */
    padding-left: 19px;     /* increase = move right */
}

/* Bottom-right: unshifted ASCII primitive (starts at bottom-right corner) */
.array-keyboard-quadrant-glyph.bottom-right {
    grid-column: 2;
    grid-row: 2;
    align-items: flex-end;
    justify-content: flex-end;
    padding-bottom: 4px;   /* increase = move up */
    padding-right: 16px;    /* increase = move left */
}

/* Key label in quadrant layout - positioned in bottom-right area */
.array-keyboard-key.quadrant-layout .array-keyboard-label {
    position: absolute;
    bottom: 7px;
    right: 9px;
    font-size: 16px;
}

/* TinyAPL label - centered at bottom when all 4 quadrants are used */
.array-keyboard-key.quadrant-layout .array-keyboard-label.tinyapl-label {
    position: absolute;
    bottom: 2px;
    right: 50%;
    transform: translateX(50%);
    font-size: 12px;
    color: #6b7280;
    opacity: 0.7;
}

/* TinyAPL 6-quadrant layout for keys with ASCII primitives
 * Layout: 3 columns × 2 rows
 * ┌─────────────────────────────────┐
 * │ symS     symPS    symPPS       │  <- TOP: shifted ASCII, prefix1+shift, prefix2+shift
 * │ sym      symP     symPP        │  <- BOTTOM: ASCII, prefix1, prefix2
 * └─────────────────────────────────┘
 */
.array-keyboard-key.hexquadrant-layout {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    padding: 0px;
    gap: 0;
}

.array-keyboard-hexquadrant-glyph {
    display: flex;
    font-size: 26px;
    line-height: 1;
}

/* Top-left: shifted ASCII (symS) */
.array-keyboard-hexquadrant-glyph.top-left {
    grid-column: 1;
    grid-row: 1;
    align-items: flex-start;
    justify-content: flex-start;
    padding-top: 8px;
    padding-left: 10px;
}

/* Top-center: prefix1+shift (symPS) */
.array-keyboard-hexquadrant-glyph.top-center {
    grid-column: 2;
    grid-row: 1;
    align-items: flex-start;
    justify-content: center;
    padding-top: 8px;
}

/* Top-right: prefix2+shift (symPPS) */
.array-keyboard-hexquadrant-glyph.top-right {
    grid-column: 3;
    grid-row: 1;
    align-items: flex-start;
    justify-content: flex-end;
    padding-top: 8px;
    padding-right: 10px;
}

/* Bottom-left: ASCII (sym) */
.array-keyboard-hexquadrant-glyph.bottom-left {
    grid-column: 1;
    grid-row: 2;
    align-items: flex-end;
    justify-content: flex-start;
    padding-bottom: 4px;
    padding-left: 10px;
}

/* Bottom-center: prefix1 (symP) */
.array-keyboard-hexquadrant-glyph.bottom-center {
    grid-column: 2;
    grid-row: 2;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 4px;
}

/* Bottom-right: prefix2 (symPP) */
.array-keyboard-hexquadrant-glyph.bottom-right {
    grid-column: 3;
    grid-row: 2;
    align-items: flex-end;
    justify-content: flex-end;
    padding-bottom: 4px;
    padding-right: 10px;
}

/* TinyAPL label for 6-quadrant layout - centered at bottom */
.array-keyboard-key.hexquadrant-layout .array-keyboard-label.tinyapl-label {
    position: absolute;
    bottom: 2px;
    right: 50%;
    transform: translateX(50%);
    font-size: 11px;
    color: #6b7280;
    opacity: 0.7;
}

/* Syntax highlighting for 6-quadrant glyphs */
.array-keyboard-hexquadrant-glyph.syntax-function         { color: var(--syntax-function); }
.array-keyboard-hexquadrant-glyph.syntax-modifier-monadic { color: var(--syntax-modifier-monadic); }
.array-keyboard-hexquadrant-glyph.syntax-modifier-dyadic  { color: var(--syntax-modifier-dyadic); }
.array-keyboard-hexquadrant-glyph.syntax-number           { color: var(--syntax-number); }
.array-keyboard-hexquadrant-glyph.syntax-comment          { color: var(--syntax-comment); }
.array-keyboard-hexquadrant-glyph.syntax-default          { color: var(--syntax-default); }
.array-keyboard-hexquadrant-glyph.syntax-uiua-function-monadic { color: var(--syntax-uiua-function-monadic); }
.array-keyboard-hexquadrant-glyph.syntax-uiua-function-dyadic  { color: var(--syntax-uiua-function-dyadic); }
.array-keyboard-hexquadrant-glyph.syntax-uiua-modifier-monadic { color: var(--syntax-uiua-modifier-monadic); }
.array-keyboard-hexquadrant-glyph.syntax-uiua-modifier-dyadic  { color: var(--syntax-uiua-modifier-dyadic); }

/* Syntax highlighting for symbols and quadrant glyphs */
.array-keyboard-symbol.syntax-function,
.array-keyboard-shift-symbol.syntax-function,
.array-keyboard-quadrant-glyph.syntax-function { color: var(--syntax-function); }

.array-keyboard-symbol.syntax-modifier-monadic,
.array-keyboard-shift-symbol.syntax-modifier-monadic,
.array-keyboard-quadrant-glyph.syntax-modifier-monadic { color: var(--syntax-modifier-monadic); }

.array-keyboard-symbol.syntax-modifier-dyadic,
.array-keyboard-shift-symbol.syntax-modifier-dyadic,
.array-keyboard-quadrant-glyph.syntax-modifier-dyadic { color: var(--syntax-modifier-dyadic); }

.array-keyboard-symbol.syntax-number,
.array-keyboard-shift-symbol.syntax-number,
.array-keyboard-quadrant-glyph.syntax-number { color: var(--syntax-number); }

.array-keyboard-symbol.syntax-comment,
.array-keyboard-shift-symbol.syntax-comment,
.array-keyboard-quadrant-glyph.syntax-comment { color: var(--syntax-comment); }

.array-keyboard-symbol.syntax-default,
.array-keyboard-shift-symbol.syntax-default,
.array-keyboard-quadrant-glyph.syntax-default { color: var(--syntax-default); }

/* Uiua-specific syntax classes */
.array-keyboard-symbol.syntax-uiua-function-monadic,
.array-keyboard-shift-symbol.syntax-uiua-function-monadic,
.array-keyboard-quadrant-glyph.syntax-uiua-function-monadic { color: var(--syntax-uiua-function-monadic); }

.array-keyboard-symbol.syntax-uiua-function-dyadic,
.array-keyboard-shift-symbol.syntax-uiua-function-dyadic,
.array-keyboard-quadrant-glyph.syntax-uiua-function-dyadic { color: var(--syntax-uiua-function-dyadic); }

.array-keyboard-symbol.syntax-uiua-modifier-monadic,
.array-keyboard-shift-symbol.syntax-uiua-modifier-monadic,
.array-keyboard-quadrant-glyph.syntax-uiua-modifier-monadic { color: var(--syntax-uiua-modifier-monadic); }

.array-keyboard-symbol.syntax-uiua-modifier-dyadic,
.array-keyboard-shift-symbol.syntax-uiua-modifier-dyadic,
.array-keyboard-quadrant-glyph.syntax-uiua-modifier-dyadic { color: var(--syntax-uiua-modifier-dyadic); }

/* Category view styles */
.array-keyboard-overlay.category-view {
    width: 1221px;
}

.array-keyboard-category-container {
    max-height: 70vh;
    overflow-y: auto;
}

.array-keyboard-category {
    margin-bottom: 28px;
}

.array-keyboard-category:last-child {
    margin-bottom: 0;
}

.array-keyboard-category-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 21px;
    font-weight: 600;
    font-variant-ligatures: none;
    margin-bottom: 14px;
    padding-bottom: 7px;
    border-bottom: 2px solid #4b5563;
}

.array-keyboard-category-title.syntax-function         { color: var(--syntax-function); }
.array-keyboard-category-title.syntax-modifier-monadic { color: var(--syntax-modifier-monadic); }
.array-keyboard-category-title.syntax-modifier-dyadic  { color: var(--syntax-modifier-dyadic); }
.array-keyboard-category-title.syntax-number           { color: var(--syntax-number); }
.array-keyboard-category-title.syntax-comment          { color: var(--syntax-comment); }
.array-keyboard-category-title.syntax-default          { color: #9CA3AF; }
.array-keyboard-category-title.syntax-stack            { color: var(--syntax-default); }
.array-keyboard-category-title.syntax-uiua-function-monadic { color: var(--syntax-uiua-function-monadic); }
.array-keyboard-category-title.syntax-uiua-function-dyadic  { color: var(--syntax-uiua-function-dyadic); }
.array-keyboard-category-title.syntax-uiua-modifier-monadic { color: var(--syntax-uiua-modifier-monadic); }
.array-keyboard-category-title.syntax-uiua-modifier-dyadic  { color: var(--syntax-uiua-modifier-dyadic); }

.array-keyboard-glyph-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 11px;
}

/* Compact category view */
.array-keyboard-category-container.compact {
    max-height: none;
}

.array-keyboard-compact-glyphs {
    display: flex;
    flex-wrap: wrap;
    gap: 11px;
    margin-bottom: 21px;
}

.array-keyboard-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 21px;
    padding-top: 14px;
    border-top: 2px solid #4b5563;
}

.array-keyboard-legend-item {
    display: flex;
    align-items: center;
    gap: 7px;
}

.array-keyboard-legend-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    flex-shrink: 0;
}

.array-keyboard-legend-dot.syntax-function         { background-color: var(--syntax-function); }
.array-keyboard-legend-dot.syntax-modifier-monadic { background-color: var(--syntax-modifier-monadic); }
.array-keyboard-legend-dot.syntax-modifier-dyadic  { background-color: var(--syntax-modifier-dyadic); }
.array-keyboard-legend-dot.syntax-number           { background-color: var(--syntax-number); }
.array-keyboard-legend-dot.syntax-comment          { background-color: var(--syntax-comment); }
.array-keyboard-legend-dot.syntax-default          { background-color: #9CA3AF; }
.array-keyboard-legend-dot.syntax-stack            { background-color: var(--syntax-default); }
.array-keyboard-legend-dot.syntax-uiua-function-monadic { background-color: var(--syntax-uiua-function-monadic); }
.array-keyboard-legend-dot.syntax-uiua-function-dyadic  { background-color: var(--syntax-uiua-function-dyadic); }
.array-keyboard-legend-dot.syntax-uiua-modifier-monadic { background-color: var(--syntax-uiua-modifier-monadic); }
.array-keyboard-legend-dot.syntax-uiua-modifier-dyadic  { background-color: var(--syntax-uiua-modifier-dyadic); }

.array-keyboard-legend-text {
    font-family: 'JetBrains Mono', monospace;
    font-size: 18px;
    font-variant-ligatures: none;
    color: #9CA3AF;
}

.array-keyboard-glyph {
    width: 67px;
    height: 56px;
    background: #1f2937;
    border: 2px solid #4b5563;
    border-radius: 7px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32px;
    padding: 0;
    transition: background-color 0.15s, border-color 0.15s;
}

/* Smaller font for trigraphs (3+ chars like NB.) to fit in fixed-width box */
.array-keyboard-glyph.trigraph {
    font-size: 23px;
}

.array-keyboard-glyph:hover {
    background: #374151;
    border-color: #6b7280;
}

.array-keyboard-glyph.nav-selected {
    background: rgba(16, 185, 129, 0.2);
    border-color: #10B981;
}

.array-keyboard-glyph.syntax-function         { color: var(--syntax-function); }
.array-keyboard-glyph.syntax-modifier-monadic { color: var(--syntax-modifier-monadic); }
.array-keyboard-glyph.syntax-modifier-dyadic  { color: var(--syntax-modifier-dyadic); }
.array-keyboard-glyph.syntax-number           { color: var(--syntax-number); }
.array-keyboard-glyph.syntax-comment          { color: var(--syntax-comment); }
.array-keyboard-glyph.syntax-default          { color: var(--syntax-default); }
.array-keyboard-glyph.syntax-stack            { color: var(--syntax-default); }
.array-keyboard-glyph.syntax-uiua-function-monadic { color: var(--syntax-uiua-function-monadic); }
.array-keyboard-glyph.syntax-uiua-function-dyadic  { color: var(--syntax-uiua-function-dyadic); }
.array-keyboard-glyph.syntax-uiua-modifier-monadic { color: var(--syntax-uiua-modifier-monadic); }
.array-keyboard-glyph.syntax-uiua-modifier-dyadic  { color: var(--syntax-uiua-modifier-dyadic); }

/* Solid border with filled background for array functions */
.array-keyboard-glyph.array-glyph {
    background: #374151;
}

/* Leader lines overlay for glyph names */
.array-keyboard-names-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    pointer-events: none;
    z-index: 10001;
    opacity: 0;
    transition: opacity 0.2s ease-in-out;
}

.array-keyboard-names-overlay.show {
    opacity: 1;
}

.array-keyboard-names-overlay svg {
    width: 100%;
    height: 100%;
}

.array-keyboard-leader-line {
    stroke: #6b7280;
    stroke-width: 2;  // Scaled 1.75x from 1 (rounded to 2 for better visibility)
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
    opacity: 0.6;
}

.array-keyboard-name-label {
    position: absolute;
    font-family: 'JetBrains Mono', monospace;
    font-size: 19px;
    font-variant-ligatures: none;
    padding: 4px 11px;
    border-radius: 5px;
    background: #374151;
    border: 2px solid #4b5563;
    white-space: nowrap;
    pointer-events: none;
}

.array-keyboard-name-label.syntax-function         { color: var(--syntax-function); border-color: color-mix(in srgb, var(--syntax-function) 25%, transparent); }
.array-keyboard-name-label.syntax-modifier-monadic { color: var(--syntax-modifier-monadic); border-color: color-mix(in srgb, var(--syntax-modifier-monadic) 25%, transparent); }
.array-keyboard-name-label.syntax-modifier-dyadic  { color: var(--syntax-modifier-dyadic); border-color: color-mix(in srgb, var(--syntax-modifier-dyadic) 25%, transparent); }
.array-keyboard-name-label.syntax-number           { color: var(--syntax-number); border-color: color-mix(in srgb, var(--syntax-number) 25%, transparent); }
.array-keyboard-name-label.syntax-comment          { color: var(--syntax-comment); border-color: color-mix(in srgb, var(--syntax-comment) 25%, transparent); }
.array-keyboard-name-label.syntax-default          { color: #e5e7eb; border-color: color-mix(in srgb, #e5e7eb 25%, transparent); }
.array-keyboard-name-label.syntax-stack            { color: var(--syntax-default); border-color: color-mix(in srgb, var(--syntax-default) 25%, transparent); }
.array-keyboard-name-label.syntax-uiua-function-monadic { color: var(--syntax-uiua-function-monadic); border-color: color-mix(in srgb, var(--syntax-uiua-function-monadic) 25%, transparent); }
.array-keyboard-name-label.syntax-uiua-function-dyadic  { color: var(--syntax-uiua-function-dyadic); border-color: color-mix(in srgb, var(--syntax-uiua-function-dyadic) 25%, transparent); }
.array-keyboard-name-label.syntax-uiua-modifier-monadic { color: var(--syntax-uiua-modifier-monadic); border-color: color-mix(in srgb, var(--syntax-uiua-modifier-monadic) 25%, transparent); }
.array-keyboard-name-label.syntax-uiua-modifier-dyadic  { color: var(--syntax-uiua-modifier-dyadic); border-color: color-mix(in srgb, var(--syntax-uiua-modifier-dyadic) 25%, transparent); }

/* Hint for names toggle */
.array-keyboard-names-hint {
    font-family: 'JetBrains Mono', monospace;
    font-size: 19px;
    font-variant-ligatures: none;
    color: #9CA3AF;
    margin-left: 21px;
}

.array-keyboard-names-hint kbd {
    background: #374151;
    border: 2px solid #4b5563;
    border-radius: 5px;
    padding: 2px 7px;
    font-size: 18px;
}

/* Search input for filtering names */
.array-keyboard-search-container {
    position: fixed;
    bottom: 35px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 10002;
    display: none;
}

.array-keyboard-search-container.show {
    display: block;
}

.array-keyboard-search-input {
    font-family: 'JetBrains Mono', monospace;
    font-size: 24px;
    font-variant-ligatures: none;
    padding: 14px 28px;
    border: 3px solid #4b5563;
    border-radius: 14px;
    background: #1f2937;
    color: #e5e7eb;
    width: 525px;
    outline: none;
    transition: border-color 0.2s;
}

.array-keyboard-search-input:focus {
    border-color: var(--syntax-function);
}

.array-keyboard-search-input::placeholder {
    color: #6b7280;
}

.array-keyboard-search-hint {
    font-family: 'JetBrains Mono', monospace;
    font-size: 19px;
    font-variant-ligatures: none;
    color: #6b7280;
    text-align: center;
    margin-top: 7px;
}

.array-keyboard-doc-links {
    font-family: 'JetBrains Mono', monospace;
    font-size: 18px;
    font-variant-ligatures: none;
    color: #6b7280;
    opacity: 0.5;
    position: absolute;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: flex-end;
}

.array-keyboard-doc-links a {
    color: var(--syntax-function);
    text-decoration: none;
    transition: opacity 0.2s;
}

.array-keyboard-doc-links a:hover {
    opacity: 1;
    text-decoration: underline;
}

.array-keyboard-doc-links .separator {
    color: #4b5563;
    margin: 0 11px;
}

/* Hover tooltip styles */
.array-keyboard-tooltip {
    background: #1f2937;
    border: 2px solid #4b5563;
    border-radius: 14px;
    padding: 21px 24px;
    box-shadow: 0 7px 35px rgba(0, 0, 0, 0.5);
    width: 560px;
    max-width: 560px;
    max-height: 90vh;
    overflow-y: auto;
    pointer-events: auto;
    opacity: 0;
    visibility: hidden;
    transform: translateX(35px);
    transition: opacity 0.2s ease-out, visibility 0.2s ease-out, transform 0.25s ease-out;
    font-family: 'JetBrains Mono', monospace;
    font-variant-ligatures: none;
    flex-shrink: 0;
    display: none;
}

.array-keyboard-tooltip.show {
    opacity: 1;
    visibility: visible;
    transform: translateX(0);
    display: block;
}

.array-keyboard-tooltip-header {
    display: flex;
    align-items: baseline;
    gap: 18px;
    margin-bottom: 14px;
    padding-bottom: 11px;
    border-bottom: 2px solid #374151;
}

.array-keyboard-tooltip-glyph {
    font-size: 49px;
    line-height: 1;
}

.array-keyboard-tooltip-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 24px;
    font-weight: 600;
    font-variant-ligatures: none;
    color: #e5e7eb;
}

.array-keyboard-tooltip-type {
    font-family: 'JetBrains Mono', monospace;
    font-size: 16px;
    font-variant-ligatures: none;
    color: #9ca3af;
    text-transform: uppercase;
    letter-spacing: 0.9px;
    margin-left: auto;
    background: #374151;
    padding: 4px 11px;
    border-radius: 5px;
}

.array-keyboard-tooltip-indicator {
    font-family: 'JetBrains Mono', monospace;
    font-size: 14px;
    font-variant-ligatures: none;
    color: #60a5fa;
    margin-left: 8px;
    background: #1e3a5f;
    padding: 3px 8px;
    border-radius: 4px;
}

.array-keyboard-tooltip-sig {
    font-family: 'JetBrains Mono', monospace;
    font-size: 18px;
    font-variant-ligatures: none;
    color: #60a5fa;
    margin-left: 14px;
    background: #1e3a5f;
    padding: 4px 11px;
    border-radius: 5px;
}

.array-keyboard-tooltip-desc {
    font-family: 'JetBrains Mono', monospace;
    font-size: 21px;
    font-variant-ligatures: none;
    color: #d1d5db;
    line-height: 1.6;
    margin-bottom: 18px;
}

.array-keyboard-tooltip-title-line {
    font-family: 'JetBrains Mono', monospace;
    font-size: 23px;
    font-weight: 600;
    font-variant-ligatures: none;
    color: #e5e7eb;
    margin-bottom: 11px;
}

.array-keyboard-tooltip-section {
    margin-bottom: 18px;
    padding-bottom: 14px;
    border-bottom: 2px solid #374151;
}

.array-keyboard-tooltip-section:last-of-type {
    border-bottom: none;
    margin-bottom: 11px;
    padding-bottom: 0;
}

.array-keyboard-tooltip-section-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 23px;
    font-weight: 600;
    font-variant-ligatures: none;
    color: #60a5fa;
    margin-bottom: 7px;
}

.array-keyboard-tooltip-section-desc {
    font-family: 'JetBrains Mono', monospace;
    font-size: 19px;
    font-variant-ligatures: none;
    color: #d1d5db;
    line-height: 1.5;
}

.array-keyboard-tooltip-example {
    font-size: 21px;
    color: #e5e7eb;
    background: #111827;
    padding: 18px;
    border-radius: 7px;
    white-space: pre-wrap;
    overflow-x: auto;
    margin-bottom: 14px;
}

.array-keyboard-tooltip-link {
    font-family: 'JetBrains Mono', monospace;
    font-size: 18px;
    font-variant-ligatures: none;
    color: var(--syntax-function);
    text-decoration: none;
    opacity: 0.7;
}

.array-keyboard-tooltip-link:hover {
    opacity: 1;
    text-decoration: underline;
}
`;

export class ArrayKeyboard {
    /**
     * Create a new ArrayKeyboard instance
     * @param {Object} options - Configuration options
     * @param {Object} options.keymap - Key to symbol mapping { 'a': '⍺', ... }
     * @param {string} options.language - Language name for display
     * @param {string} options.prefixKey - The prefix key (e.g., '`' or '\\')
     * @param {string} options.fontFamily - Font family for symbols
     * @param {Object} options.syntaxRules - Syntax highlighting rules { functions: [], monadic: [], ... }
     * @param {Array} options.layout - Custom keyboard layout (optional)
     * @param {string} options.toggleKey - Key to toggle keyboard (default: 'k')
     * @param {HTMLElement} options.container - Container element (default: document.body)
     * @param {boolean} options.enabled - Whether keyboard is enabled (default: true)
     * @param {string} options.displayMode - 'keyboard', 'category', or 'tinyapl' (default: 'keyboard')
     * @param {Object} options.glyphCategories - For category mode: { categoryName: { glyphs: [], label: '', syntaxClass: '' }, ... }
     * @param {string} options.categoryTitle - Custom title for category view (default: '{language} Glyphs')
     * @param {Object} options.glyphNames - Glyph to name mapping for leader line labels { '⍺': 'alpha', ... }
     * @param {Object} options.docLinks - Documentation links { layout: 'url', primitives: 'url', syntax: 'url' }
     * @param {boolean} options.compactCategories - For category mode: show all glyphs inline with legend at bottom (default: false)
     * @param {string} options.logoPath - Path to logo image to display instead of text title (optional)
     * @param {Object} options.glyphDocs - Glyph documentation for hover tooltips { '⥊': { monadic: '...', ... }, ... }
     * @param {Array} options.tinyaplKeyboard - TinyAPL keyboard data with 4 prefix levels (optional)
     * @param {Function} options.onGlyphClick - Callback when a glyph is clicked: (glyph) => void (optional)
     * @param {Function} options.onVisibilityChange - Callback when visibility changes: (visible) => void (optional)
     */
    constructor(options = {}) {
        this.keymap = options.keymap || {};
        this.language = options.language || 'Array';
        this.prefixKey = options.prefixKey || '`';
        this.fontFamily = options.fontFamily || 'monospace';
        this.syntaxRules = options.syntaxRules || {};
        this.layout = options.layout || defaultLayout;
        this.toggleKey = options.toggleKey || 'k';
        this.container = options.container || document.body;
        this.enabled = options.enabled !== false; // Default to true
        this.displayMode = options.displayMode || 'keyboard';
        this.glyphCategories = options.glyphCategories || null;
        this.categoryTitle = options.categoryTitle || null;
        this.glyphNames = options.glyphNames || null;
        this.docLinks = options.docLinks || null;
        this.compactCategories = options.compactCategories || false;
        this.logoPath = options.logoPath || null;
        this.glyphDocs = options.glyphDocs || null;
        this.tinyaplKeyboard = options.tinyaplKeyboard || null;
        this.onGlyphClick = options.onGlyphClick || null;
        this.onVisibilityChange = options.onVisibilityChange || null;
        
        this.wrapper = null;
        this.overlay = null;
        this.namesOverlay = null;
        this.namesVisible = false;
        this.searchInput = null;
        this.searchVisible = false;
        this.searchFilter = '';
        this.styleElement = null;
        this.keydownHandler = null;
        this.resizeHandler = null;
        this.tooltip = null;
        this.tooltipTimeout = null;
        this.currentTooltipGlyph = null;
        this.currentTooltipDocUrl = null;
        this.tooltipLeftPos = null;
        
        // Arrow navigation state
        this.navRow = null;
        this.navCol = null;
        this.navActive = false;
        this.navGlyphIndex = 0; // Index of glyph within current key (for Shift cycling)
        this._recreateGeneration = 0;
        
        this._injectStyles();
        this._createWrapper();
        this._createOverlay();
        this._createNamesOverlay();
        this._createTooltip();
        this._setupKeyboardShortcuts();
        this._setupResizeHandler();
    }
    
    /**
     * Setup resize handler to redraw leader lines on zoom/resize
     */
    _setupResizeHandler() {
        this.resizeHandler = () => {
            if (this.isVisible()) {
                this._updateScale();
            }
            if (this.namesVisible) {
                this._updateLeaderLines();
            }
        };
        window.addEventListener('resize', this.resizeHandler);
    }
    
    /**
     * Calculate and apply a CSS scale transform so the keyboard + tooltip
     * fits within the viewport on smaller screens.
     */
    _updateScale() {
        if (!this.wrapper) return;
        
        // Temporarily remove scale to measure natural size
        this.wrapper.style.transform = 'translate(-50%, -50%)';
        
        const rect = this.wrapper.getBoundingClientRect();
        const naturalWidth = rect.width;
        const naturalHeight = rect.height;
        
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Use 95% of viewport as the target area (matching the old max-width: 95vw intent)
        const scaleX = (viewportWidth * 0.95) / naturalWidth;
        const scaleY = (viewportHeight * 0.95) / naturalHeight;
        const scale = Math.min(scaleX, scaleY, 1); // Never scale up, only down
        
        this.wrapper.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }
    
    /**
     * Inject CSS styles into the document
     */
    _injectStyles() {
        if (document.getElementById('array-keyboard-styles')) return;
        
        this.styleElement = document.createElement('style');
        this.styleElement.id = 'array-keyboard-styles';
        this.styleElement.textContent = defaultStyles;
        document.head.appendChild(this.styleElement);
    }
    
    /**
     * Get syntax class for a symbol
     * Delegates to the canonical getSyntaxClass in syntax.js
     */
    _getSyntaxClass(symbol) {
        if (!symbol) return 'empty';
        return getSyntaxClass(symbol, this.language.toLowerCase());
    }
    
    /**
     * Get syntax class from glyph categories (for category view)
     */
    _getCategorySyntaxClass(symbol) {
        if (!symbol || !this.glyphCategories) return null;
        
        for (const [categoryKey, categoryData] of Object.entries(this.glyphCategories)) {
            const { glyphs, syntaxClass } = categoryData;
            if (glyphs && glyphs.includes(symbol)) {
                return syntaxClass || 'syntax-default';
            }
        }
        return null;
    }
    
    /**
     * Get the appropriate syntax class for a symbol (category mode uses categories, keyboard mode uses syntax rules)
     */
    _getNameLabelSyntaxClass(symbol) {
        // In category mode, prefer the category syntax class
        if (this.displayMode === 'category' && this.glyphCategories) {
            const categoryClass = this._getCategorySyntaxClass(symbol);
            if (categoryClass) return categoryClass;
        }
        // Fall back to syntax rules
        return this._getSyntaxClass(symbol);
    }
    
    /**
     * Create the wrapper container for keyboard and tooltip
     */
    _createWrapper() {
        this.wrapper = document.createElement('div');
        this.wrapper.className = 'array-keyboard-wrapper';
        this.container.appendChild(this.wrapper);
    }
    
    /**
     * Create the keyboard overlay element
     */
    _createOverlay() {
        this.overlay = document.createElement('div');
        this.overlay.className = 'array-keyboard-overlay';
        
        // Add category-view class for wider display
        if (this.displayMode === 'category') {
            this.overlay.classList.add('category-view');
        }
        
        // Header
        const header = document.createElement('div');
        header.className = 'array-keyboard-header';
        
        // Title: use logo + text if logoPath provided, otherwise text only
        const titleElement = document.createElement('span');
        titleElement.className = 'array-keyboard-title';
        
        if (this.logoPath) {
            const logo = document.createElement('img');
            logo.className = 'array-keyboard-logo';
            logo.src = this.logoPath;
            logo.alt = this.language;
            titleElement.appendChild(logo);
            
            // Add descriptive text after logo
            const textSpan = document.createElement('span');
            if (this.displayMode === 'category') {
                textSpan.textContent = this.categoryTitle ? this.categoryTitle.replace(this.language, '').trim() : 'Glyphs';
            } else {
                textSpan.textContent = `Keyboard (prefix: ${this.prefixKey})`;
            }
            titleElement.appendChild(textSpan);
            
            // Add primitives link arrow for category mode
            if (this.displayMode === 'category' && this.docLinks && this.docLinks.primitives) {
                const arrowLink = document.createElement('a');
                arrowLink.className = 'array-keyboard-title-link';
                arrowLink.href = this.docLinks.primitives;
                arrowLink.target = '_blank';
                arrowLink.rel = 'noopener';
                arrowLink.innerHTML = '↗';
                arrowLink.title = 'View documentation';
                titleElement.appendChild(arrowLink);
            }
        } else {
            if (this.displayMode === 'category') {
                titleElement.textContent = this.categoryTitle || `${this.language} Glyphs`;
                
                // Add primitives link arrow for category mode (no logo)
                if (this.docLinks && this.docLinks.primitives) {
                    const arrowLink = document.createElement('a');
                    arrowLink.className = 'array-keyboard-title-link';
                    arrowLink.href = this.docLinks.primitives;
                    arrowLink.target = '_blank';
                    arrowLink.rel = 'noopener';
                    arrowLink.innerHTML = '↗';
                    arrowLink.title = 'View documentation';
                    titleElement.appendChild(arrowLink);
                }
            } else {
                titleElement.textContent = `${this.language} Keyboard (prefix: ${this.prefixKey})`;
            }
        }
        
        const hintContainer = document.createElement('span');
        hintContainer.className = 'array-keyboard-hint';
        hintContainer.textContent = `ctrl+${this.toggleKey.toLowerCase()} to toggle`;
        
        // Add names hint if glyphNames are available
        if (this.glyphNames) {
            const namesHint = document.createElement('span');
            namesHint.className = 'array-keyboard-names-hint';
            namesHint.innerHTML = `<kbd>s</kbd> search`;
            hintContainer.appendChild(namesHint);
        }
        
        header.appendChild(titleElement);
        header.appendChild(hintContainer);
        this.overlay.appendChild(header);
        
        if (this.displayMode === 'category' && this.glyphCategories) {
            this._createCategoryView();
        } else if (this.displayMode === 'tinyapl' && this.tinyaplKeyboard) {
            this._createTinyaplKeyboardView();
        } else {
            this._createKeyboardView();
        }
        
        // Create invisible spacer to maintain consistent height (prevents jitter)
        this.spacer = document.createElement('div');
        this.spacer.className = 'array-keyboard-spacer';
        this.spacer.appendChild(this.overlay);
        this.wrapper.appendChild(this.spacer);
    }
    
    /**
     * Check if a character is a primitive (has a glyph name)
     */
    _isPrimitive(char) {
        return char && this.glyphNames && this.glyphNames.hasOwnProperty(char);
    }
    
    /**
     * Check if a key is a letter key (a-z)
     */
    _isLetterKey(key) {
        return key && key.length === 1 && key >= 'a' && key <= 'z';
    }
    
    /**
     * Check if a key is a number key (0-9)
     */
    _isNumberKey(key) {
        return key && key.length === 1 && key >= '0' && key <= '9';
    }
    
    /**
     * Create keyboard layout view
     */
    _createKeyboardView() {
        const rowsContainer = document.createElement('div');
        rowsContainer.className = 'array-keyboard-rows';
        
        const totalRows = this.layout.length;
        this.layout.forEach((row, rowIndex) => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'array-keyboard-row';
            
            row.keys.forEach((key, keyIndex) => {
                const keyDiv = document.createElement('div');
                keyDiv.className = 'array-keyboard-key';
                
                if (key === ' ') {
                    keyDiv.classList.add('space');
                }
                
                const symbol = this.keymap[key] || '';
                const shiftedKey = row.shifted[keyIndex];
                const shiftedSymbol = this.keymap[shiftedKey] || '';
                
                // Key label
                let displayLabel = key;
                if (key === ' ') displayLabel = 'Space';
                else if (key === '\\') displayLabel = '\\';
                else if (key === "'") displayLabel = "'";
                else displayLabel = key.toUpperCase();
                
                // Determine key type and whether ASCII chars are primitives
                const isLetter = this._isLetterKey(key);
                const isNumber = this._isNumberKey(key);
                const baseAsciiIsPrimitive = this._isPrimitive(key);
                const shiftedAsciiIsPrimitive = this._isPrimitive(shiftedKey);
                
                // Use quadrant layout for symbol/number keys with ASCII primitives
                const useQuadrantLayout = !isLetter && (baseAsciiIsPrimitive || shiftedAsciiIsPrimitive);
                
                if (useQuadrantLayout) {
                    this._createQuadrantKey(keyDiv, {
                        key,
                        shiftedKey,
                        symbol,
                        shiftedSymbol,
                        displayLabel,
                        isNumber,
                        baseAsciiIsPrimitive,
                        shiftedAsciiIsPrimitive
                    });
                } else {
                    // Standard layout for letter keys and non-primitive symbol keys
                    const shiftedSyntaxClass = shiftedSymbol ? this._getSyntaxClass(shiftedSymbol) : 'empty';
                    const symbolSyntaxClass = symbol ? this._getSyntaxClass(symbol) : 'empty';
                    
                    // Shift symbol
                    const shiftSymbolSpan = document.createElement('span');
                    shiftSymbolSpan.className = `array-keyboard-shift-symbol ${shiftedSyntaxClass}`;
                    shiftSymbolSpan.style.fontFamily = this.fontFamily;
                    shiftSymbolSpan.textContent = shiftedSymbol || '';
                    if (shiftedSymbol) {
                        this._addHoverHandlers(shiftSymbolSpan, shiftedSymbol);
                        this._addClickHandler(shiftSymbolSpan, shiftedSymbol);
                    }
                    
                    // Main symbol
                    const symbolSpan = document.createElement('span');
                    symbolSpan.className = `array-keyboard-symbol ${symbolSyntaxClass}`;
                    symbolSpan.style.fontFamily = this.fontFamily;
                    symbolSpan.textContent = symbol || '';
                    if (symbol) {
                        this._addHoverHandlers(symbolSpan, symbol);
                        this._addClickHandler(symbolSpan, symbol);
                    }
                    
                    // Key label
                    const labelSpan = document.createElement('span');
                    labelSpan.className = 'array-keyboard-label';
                    labelSpan.textContent = displayLabel;
                    
                    keyDiv.appendChild(shiftSymbolSpan);
                    keyDiv.appendChild(symbolSpan);
                    keyDiv.appendChild(labelSpan);
                }
                
                rowDiv.appendChild(keyDiv);
            });
            
            // Add doc links to the last row (space bar row)
            if (rowIndex === totalRows - 1 && this.docLinks && (this.docLinks.layout || this.docLinks.primitives || this.docLinks.syntax)) {
                const linksContainer = document.createElement('span');
                linksContainer.className = 'array-keyboard-doc-links';
                
                const links = [];
                if (this.docLinks.layout) {
                    links.push(`<a href="${this.docLinks.layout}" target="_blank" rel="noopener">layout</a>`);
                }
                if (this.docLinks.primitives) {
                    links.push(`<a href="${this.docLinks.primitives}" target="_blank" rel="noopener">primitives</a>`);
                }
                if (this.docLinks.syntax) {
                    links.push(`<a href="${this.docLinks.syntax}" target="_blank" rel="noopener">syntax</a>`);
                }
                linksContainer.innerHTML = links.join('<span class="separator">|</span>');
                
                rowDiv.appendChild(linksContainer);
            }
            
            rowsContainer.appendChild(rowDiv);
        });
        
        this.overlay.appendChild(rowsContainer);
    }
    
    /**
     * Create a quadrant-based key layout for symbol/number keys with ASCII primitives
     * 
     * Consistent layout with SHIFT values always on top:
     * ┌─────────────────────┐
     * │ SHIFT+prefix  SHIFT+ASCII │  <- TOP ROW: shifted values
     * │ prefix        ASCII/label │  <- BOTTOM ROW: unshifted values
     * └─────────────────────┘
     * 
     * For number key `1` (where `!` is a primitive):
     * ┌─────────┐
     * │ ⎉   !  │  <- shifted prefix, shifted ASCII primitive
     * │ ˘   1  │  <- unshifted prefix, number label
     * └─────────┘
     * 
     * For symbol key `=` (where both `=` and `+` are primitives):
     * ┌─────────┐
     * │ ⋆   +  │  <- shifted prefix, shifted ASCII primitive
     * │ ×   =  │  <- unshifted prefix, base ASCII primitive
     * └─────────┘
     */
    _createQuadrantKey(keyDiv, opts) {
        const {
            key,
            shiftedKey,
            symbol,
            shiftedSymbol,
            displayLabel,
            isNumber,
            baseAsciiIsPrimitive,
            shiftedAsciiIsPrimitive
        } = opts;
        
        keyDiv.classList.add('quadrant-layout');
        
        // Collect all glyphs to display
        const glyphs = [];
        
        const hasSymbol = symbol && symbol !== '';
        const hasShiftedSymbol = shiftedSymbol && shiftedSymbol !== '';
        
        // TOP ROW: shifted values (left = shifted prefix, right = shifted ASCII)
        if (hasShiftedSymbol) {
            glyphs.push({ char: shiftedSymbol, position: 'top-left', type: 'prefix-shifted' });
        }
        if (shiftedAsciiIsPrimitive) {
            glyphs.push({ char: shiftedKey, position: 'top-right', type: 'ascii-shifted' });
        }
        
        // BOTTOM ROW: unshifted values (left = unshifted prefix, right = base ASCII or label)
        if (hasSymbol) {
            glyphs.push({ char: symbol, position: 'bottom-left', type: 'prefix' });
        }
        if (baseAsciiIsPrimitive) {
            glyphs.push({ char: key, position: 'bottom-right', type: 'ascii-primitive' });
        }
        
        // Create glyph elements
        glyphs.forEach(g => {
            const span = document.createElement('span');
            const syntaxClass = this._getSyntaxClass(g.char);
            span.className = `array-keyboard-quadrant-glyph ${syntaxClass} ${g.position}`;
            span.style.fontFamily = this.fontFamily;
            span.textContent = g.char;
            span.dataset.type = g.type;
            this._addHoverHandlers(span, g.char);
            this._addClickHandler(span, g.char);
            keyDiv.appendChild(span);
        });
        
        // Add key label in bottom-right corner (like letters) for:
        // - Number keys: always show the number
        // - Symbol keys: show if the base ASCII is NOT a primitive (so we need to identify the key)
        if (isNumber || !baseAsciiIsPrimitive) {
            const labelSpan = document.createElement('span');
            labelSpan.className = 'array-keyboard-label';
            labelSpan.textContent = displayLabel;
            keyDiv.appendChild(labelSpan);
        }
    }
    
    /**
     * Create TinyAPL keyboard view with 4-glyph or 6-glyph layout (double-prefix system)
     * 
     * TinyAPL uses: prefix1 + key, prefix1 + shift+key, prefix2 + key, prefix2 + shift+key
     * 
     * Standard 4-quadrant layout (for keys without ASCII primitives):
     * ┌─────────────────────┐
     * │ symPS     symPPS   │  <- TOP ROW: shifted values (prefix1 left, prefix2 right)
     * │ symP      symPP    │  <- BOTTOM ROW: unshifted values
     * └─────────────────────┘
     * 
     * 6-quadrant layout (for keys where sym or symS is an ASCII primitive):
     * ┌─────────────────────────────────┐
     * │ symS     symPS    symPPS       │  <- TOP: shifted ASCII, prefix1+shift, prefix2+shift
     * │ sym      symP     symPP        │  <- BOTTOM: ASCII, prefix1, prefix2
     * └─────────────────────────────────┘
     */
    _createTinyaplKeyboardView() {
        const rowsContainer = document.createElement('div');
        rowsContainer.className = 'array-keyboard-rows';
        
        // Group keyboard data by row (using standard QWERTY layout)
        const rowCodes = [
            ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
            ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
            ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
            ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
            ['Space']
        ];
        
        // Create a lookup map from code to keyboard entry
        const keyLookup = {};
        for (const k of this.tinyaplKeyboard) {
            keyLookup[k.code] = k;
        }
        
        const totalRows = rowCodes.length;
        rowCodes.forEach((rowKeys, rowIndex) => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'array-keyboard-row';
            
            rowKeys.forEach(code => {
                const keyData = keyLookup[code];
                if (!keyData) return;
                
                const keyDiv = document.createElement('div');
                keyDiv.className = 'array-keyboard-key';
                
                if (code === 'Space') {
                    keyDiv.classList.add('space');
                }
                
                // Determine display label
                let displayLabel = keyData.sym;
                if (code === 'Space') displayLabel = 'Space';
                else if (keyData.sym === '\\') displayLabel = '\\';
                else if (keyData.sym === "'") displayLabel = "'";
                else if (keyData.sym.length === 1 && keyData.sym >= 'a' && keyData.sym <= 'z') {
                    displayLabel = keyData.sym.toUpperCase();
                }
                
                // Check if this key has any prefix glyphs
                const hasAnyGlyph = keyData.symP || keyData.symPS || keyData.symPP || keyData.symPPS;
                
                // Check if the base ASCII characters are primitives (for 6-quadrant layout)
                const symIsPrimitive = this._isPrimitive(keyData.sym);
                const symSIsPrimitive = this._isPrimitive(keyData.symS);
                const hasAsciiPrimitive = symIsPrimitive || symSIsPrimitive;
                
                if (hasAsciiPrimitive && hasAnyGlyph) {
                    // Use 6-quadrant layout for keys with ASCII primitives
                    keyDiv.classList.add('hexquadrant-layout');
                    
                    const glyphs = [];
                    
                    // TOP ROW: shifted ASCII, prefix1+shift, prefix2+shift
                    if (symSIsPrimitive) {
                        glyphs.push({ char: keyData.symS, position: 'top-left', type: 'ascii-shifted' });
                    }
                    if (keyData.symPS) {
                        glyphs.push({ char: keyData.symPS, position: 'top-center', type: 'prefix1-shifted' });
                    }
                    if (keyData.symPPS) {
                        glyphs.push({ char: keyData.symPPS, position: 'top-right', type: 'prefix2-shifted' });
                    }
                    
                    // BOTTOM ROW: ASCII, prefix1, prefix2
                    if (symIsPrimitive) {
                        glyphs.push({ char: keyData.sym, position: 'bottom-left', type: 'ascii' });
                    }
                    if (keyData.symP) {
                        glyphs.push({ char: keyData.symP, position: 'bottom-center', type: 'prefix1' });
                    }
                    if (keyData.symPP) {
                        glyphs.push({ char: keyData.symPP, position: 'bottom-right', type: 'prefix2' });
                    }
                    
                    // Create glyph elements
                    glyphs.forEach(g => {
                        const span = document.createElement('span');
                        const syntaxClass = this._getSyntaxClass(g.char);
                        span.className = `array-keyboard-hexquadrant-glyph ${syntaxClass} ${g.position}`;
                        span.style.fontFamily = this.fontFamily;
                        span.textContent = g.char;
                        span.dataset.type = g.type;
                        this._addHoverHandlers(span, g.char);
                        this._addClickHandler(span, g.char);
                        keyDiv.appendChild(span);
                    });
                    
                    // Add key label (smaller, positioned at bottom center)
                    const labelSpan = document.createElement('span');
                    labelSpan.className = 'array-keyboard-label tinyapl-label';
                    labelSpan.textContent = displayLabel;
                    keyDiv.appendChild(labelSpan);
                } else if (hasAnyGlyph) {
                    // Use standard 4-quadrant layout showing prefix levels
                    keyDiv.classList.add('quadrant-layout');
                    
                    const glyphs = [];
                    
                    // TOP ROW: shifted values
                    if (keyData.symPS) {
                        glyphs.push({ char: keyData.symPS, position: 'top-left', type: 'prefix1-shifted' });
                    }
                    if (keyData.symPPS) {
                        glyphs.push({ char: keyData.symPPS, position: 'top-right', type: 'prefix2-shifted' });
                    }
                    
                    // BOTTOM ROW: unshifted values
                    if (keyData.symP) {
                        glyphs.push({ char: keyData.symP, position: 'bottom-left', type: 'prefix1' });
                    }
                    if (keyData.symPP) {
                        glyphs.push({ char: keyData.symPP, position: 'bottom-right', type: 'prefix2' });
                    }
                    
                    // Create glyph elements
                    glyphs.forEach(g => {
                        const span = document.createElement('span');
                        const syntaxClass = this._getSyntaxClass(g.char);
                        span.className = `array-keyboard-quadrant-glyph ${syntaxClass} ${g.position}`;
                        span.style.fontFamily = this.fontFamily;
                        span.textContent = g.char;
                        span.dataset.type = g.type;
                        this._addHoverHandlers(span, g.char);
                        this._addClickHandler(span, g.char);
                        keyDiv.appendChild(span);
                    });
                    
                    // Add key label (smaller, positioned in corner)
                    const labelSpan = document.createElement('span');
                    labelSpan.className = 'array-keyboard-label tinyapl-label';
                    labelSpan.textContent = displayLabel;
                    keyDiv.appendChild(labelSpan);
                } else {
                    // Empty key - just show label
                    const labelSpan = document.createElement('span');
                    labelSpan.className = 'array-keyboard-label';
                    labelSpan.textContent = displayLabel;
                    keyDiv.appendChild(labelSpan);
                }
                
                rowDiv.appendChild(keyDiv);
            });
            
            // Add doc links to the last row (space bar row)
            if (rowIndex === totalRows - 1 && this.docLinks && (this.docLinks.layout || this.docLinks.primitives || this.docLinks.syntax)) {
                const linksContainer = document.createElement('span');
                linksContainer.className = 'array-keyboard-doc-links';
                
                const links = [];
                if (this.docLinks.layout) {
                    links.push(`<a href="${this.docLinks.layout}" target="_blank" rel="noopener">layout</a>`);
                }
                if (this.docLinks.primitives) {
                    links.push(`<a href="${this.docLinks.primitives}" target="_blank" rel="noopener">primitives</a>`);
                }
                if (this.docLinks.syntax) {
                    links.push(`<a href="${this.docLinks.syntax}" target="_blank" rel="noopener">syntax</a>`);
                }
                linksContainer.innerHTML = links.join('<span class="separator">|</span>');
                
                rowDiv.appendChild(linksContainer);
            }
            
            rowsContainer.appendChild(rowDiv);
        });
        
        this.overlay.appendChild(rowsContainer);
    }
    
    /**
     * Create category-based glyph view
     */
    _createCategoryView() {
        const container = document.createElement('div');
        container.className = 'array-keyboard-category-container';
        
        // Check if compact mode is enabled
        if (this.compactCategories) {
            this._createCompactCategoryView(container);
        } else {
            this._createStandardCategoryView(container);
        }
        
        this.overlay.appendChild(container);
    }
    
    /**
     * Create standard category view with separate sections
     */
    _createStandardCategoryView(container) {
        for (const [categoryKey, categoryData] of Object.entries(this.glyphCategories)) {
            const { glyphs, label, syntaxClass } = categoryData;
            if (!glyphs || glyphs.length === 0) continue;
            
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'array-keyboard-category';
            
            // Category title
            const titleDiv = document.createElement('div');
            titleDiv.className = `array-keyboard-category-title ${syntaxClass || 'syntax-default'}`;
            titleDiv.textContent = label || categoryKey;
            categoryDiv.appendChild(titleDiv);
            
            // Glyph grid
            const glyphGrid = document.createElement('div');
            glyphGrid.className = 'array-keyboard-glyph-grid';
            
            for (const glyph of glyphs) {
                const glyphDiv = document.createElement('div');
                let className = `array-keyboard-glyph ${syntaxClass || 'syntax-default'}`;
                // Smaller font for trigraphs (3+ chars)
                if (glyph.length >= 3) {
                    className += ' trigraph';
                }
                glyphDiv.className = className;
                glyphDiv.style.fontFamily = this.fontFamily;
                glyphDiv.textContent = glyph;
                this._addHoverHandlers(glyphDiv, glyph);
                this._addClickHandler(glyphDiv, glyph);
                glyphGrid.appendChild(glyphDiv);
            }
            
            categoryDiv.appendChild(glyphGrid);
            container.appendChild(categoryDiv);
        }
    }
    
    /**
     * Create compact category view with all glyphs inline and legend at bottom
     */
    _createCompactCategoryView(container) {
        container.classList.add('compact');
        
        // Single row of all glyphs
        const glyphRow = document.createElement('div');
        glyphRow.className = 'array-keyboard-compact-glyphs';
        
        // Collect legend items (deduplicated by label)
        const legendMap = new Map();
        
        for (const [categoryKey, categoryData] of Object.entries(this.glyphCategories)) {
            const { glyphs, label, syntaxClass, isArray } = categoryData;
            if (!glyphs || glyphs.length === 0) continue;
            
            // Add glyphs to the row
            for (const glyph of glyphs) {
                const glyphDiv = document.createElement('div');
                let className = `array-keyboard-glyph ${syntaxClass || 'syntax-default'}`;
                if (isArray) {
                    className += ' array-glyph';
                }
                // Smaller font for trigraphs (3+ chars)
                if (glyph.length >= 3) {
                    className += ' trigraph';
                }
                glyphDiv.className = className;
                glyphDiv.style.fontFamily = this.fontFamily;
                glyphDiv.textContent = glyph;
                this._addHoverHandlers(glyphDiv, glyph);
                this._addClickHandler(glyphDiv, glyph);
                glyphRow.appendChild(glyphDiv);
            }
            
            // Track for legend (deduplicate by label)
            const legendLabel = label || categoryKey;
            if (!legendMap.has(legendLabel)) {
                legendMap.set(legendLabel, { label: legendLabel, syntaxClass: syntaxClass || 'syntax-default' });
            }
        }
        
        container.appendChild(glyphRow);
        
        // Create legend at bottom
        const legend = document.createElement('div');
        legend.className = 'array-keyboard-legend';
        
        for (const item of legendMap.values()) {
            const legendItem = document.createElement('div');
            legendItem.className = 'array-keyboard-legend-item';
            
            const dot = document.createElement('span');
            dot.className = `array-keyboard-legend-dot ${item.syntaxClass}`;
            
            const text = document.createElement('span');
            text.className = 'array-keyboard-legend-text';
            text.textContent = item.label;
            
            legendItem.appendChild(dot);
            legendItem.appendChild(text);
            legend.appendChild(legendItem);
        }
        
        container.appendChild(legend);
    }
    
    /**
     * Create the names overlay with leader lines
     */
    _createNamesOverlay() {
        if (!this.glyphNames) return;
        
        this.namesOverlay = document.createElement('div');
        this.namesOverlay.className = 'array-keyboard-names-overlay';
        
        // Create SVG for leader lines
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'array-keyboard-leader-svg');
        this.namesOverlay.appendChild(svg);
        
        this.container.appendChild(this.namesOverlay);
    }
    
    /**
     * Create hover tooltip element
     */
    _createTooltip() {
        if (!this.glyphDocs) return;
        
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'array-keyboard-tooltip';
        
        // Tooltip stays visible until hovering another glyph or closing keyboard
        // No mouseenter/mouseleave hiding needed
        
        // Append to wrapper for flexbox positioning
        if (this.wrapper) {
            this.wrapper.appendChild(this.tooltip);
        }
    }
    
    /**
     * Show tooltip for a glyph
     * @param {string} glyph - The glyph character
     * @param {HTMLElement} targetEl - The element being hovered
     * @param {string|null} filterSection - Optional: 'monad' or 'dyad' to show only that section
     * @param {string|null} glyphIndicator - Optional: indicator like "(1/2)" for cycling through glyphs
     */
    _showTooltip(glyph, targetEl, filterSection = null, glyphIndicator = null) {
        if (!this.tooltip || !this.glyphDocs) return;
        
        const doc = this.glyphDocs[glyph];
        if (!doc) return;
        
        // Clear any pending hide timeout
        if (this.tooltipTimeout) {
            clearTimeout(this.tooltipTimeout);
            this.tooltipTimeout = null;
        }
        
        // Track current glyph (with filter and indicator for uniqueness)
        const tooltipKey = glyph + (filterSection || '') + (glyphIndicator || '');
        
        // Skip if already showing this exact tooltip
        if (this.currentTooltipGlyph === tooltipKey && this.tooltip.classList.contains('show')) {
            return;
        }
        this.currentTooltipGlyph = tooltipKey;
        this.currentTooltipDocUrl = doc.docUrl || null;
        
        // Build tooltip content
        let html = '<div class="array-keyboard-tooltip-header">';
        
        // Glyph with syntax coloring and language font (use category-aware class to match keyboard)
        const syntaxClass = this._getNameLabelSyntaxClass(glyph);
        html += `<span class="array-keyboard-tooltip-glyph ${syntaxClass}" style="font-family: ${this.fontFamily}">${glyph}</span>`;
        
        // Glyph indicator (for shift cycling)
        if (glyphIndicator) {
            html += `<span class="array-keyboard-tooltip-indicator">${glyphIndicator}</span>`;
        }
        
        // Type badge
        html += `<span class="array-keyboard-tooltip-type">${doc.type}</span>`;
        
        // Signature (args → outputs) for Uiua
        if (doc.signature) {
            html += `<span class="array-keyboard-tooltip-sig">${this._escapeHtml(doc.signature)}</span>`;
        }
        html += '</div>';
        
        // Check if doc has overloads array (TinyAPL), monad/dyad structure (BQN, J) or simple name/description (Uiua)
        if (doc.overloads && doc.overloads.length > 0) {
            // TinyAPL style: multiple overloads per glyph
            for (const overload of doc.overloads) {
                html += '<div class="array-keyboard-tooltip-section">';
                html += `<div class="array-keyboard-tooltip-section-title">${this._escapeHtml(overload.name)}</div>`;
                if (overload.pattern) {
                    html += `<div class="array-keyboard-tooltip-example" style="font-family: ${this.fontFamily}">${highlightCode(overload.pattern, this.language)}</div>`;
                }
                if (overload.description) {
                    html += `<div class="array-keyboard-tooltip-section-desc">${this._escapeHtml(overload.description)}</div>`;
                }
                if (overload.example) {
                    html += `<div class="array-keyboard-tooltip-example" style="font-family: ${this.fontFamily}">${highlightCode(overload.example, this.language)}</div>`;
                }
                html += '</div>';
            }
        } else if (doc.monad || doc.dyad) {
            // BQN/J style: separate monad and dyad sections
            // If filterSection is set, only show that section
            const showMonad = doc.monad && (!filterSection || filterSection === 'monad');
            const showDyad = doc.dyad && (!filterSection || filterSection === 'dyad');
            
            if (showMonad) {
                html += '<div class="array-keyboard-tooltip-section">';
                html += `<div class="array-keyboard-tooltip-section-title">${this._escapeHtml(doc.monad.name)}</div>`;
                if (doc.monad.description) {
                    html += `<div class="array-keyboard-tooltip-section-desc">${this._escapeHtml(doc.monad.description)}</div>`;
                }
                // Show monad example if available
                if (doc.monad.example) {
                    html += `<div class="array-keyboard-tooltip-example" style="font-family: ${this.fontFamily}">${highlightCode(doc.monad.example, this.language)}</div>`;
                }
                html += '</div>';
            }
            
            if (showDyad) {
                html += '<div class="array-keyboard-tooltip-section">';
                html += `<div class="array-keyboard-tooltip-section-title">${this._escapeHtml(doc.dyad.name)}</div>`;
                if (doc.dyad.description) {
                    html += `<div class="array-keyboard-tooltip-section-desc">${this._escapeHtml(doc.dyad.description)}</div>`;
                }
                // Show dyad example if available
                if (doc.dyad.example) {
                    html += `<div class="array-keyboard-tooltip-example" style="font-family: ${this.fontFamily}">${highlightCode(doc.dyad.example, this.language)}</div>`;
                }
                html += '</div>';
            }
        } else {
            // Uiua style: simple name and description
            if (doc.name) {
                html += `<div class="array-keyboard-tooltip-title-line">${this._escapeHtml(doc.name)}</div>`;
            }
            
            if (doc.description) {
                const shortDesc = doc.description.length > 200 ? doc.description.substring(0, 197) + '...' : doc.description;
                html += `<div class="array-keyboard-tooltip-desc">${this._escapeHtml(shortDesc)}</div>`;
            }
            
            // Example (with language font for code) - for Uiua style
            if (doc.example) {
                html += `<div class="array-keyboard-tooltip-example" style="font-family: ${this.fontFamily}">${highlightCode(doc.example, this.language)}</div>`;
            }
        }
        
        // Doc link
        if (doc.docUrl) {
            html += `<a class="array-keyboard-tooltip-link" href="${doc.docUrl}" target="_blank" rel="noopener">View full docs ↗</a>`;
        }
        
        this.tooltip.innerHTML = html;
        
        // Position tooltip
        this._positionTooltip(targetEl);
        
        // Show tooltip
        const wasHidden = !this.tooltip.classList.contains('show');
        this.tooltip.classList.add('show');
        
        // Make links clickable
        this.tooltip.style.pointerEvents = 'auto';
        
        // Recalculate scale if tooltip just became visible (adds width to wrapper)
        if (wasHidden) {
            this._updateScale();
        }
    }
    
    /**
     * Position tooltip - now handled by flexbox wrapper, just ensure it's visible
     */
    _positionTooltip(targetEl) {
        // Positioning is now handled by flexbox wrapper
        // The wrapper centers both elements together, and flexbox handles the gap
        // No manual positioning needed - just show the tooltip
    }
    
    /**
     * Hide tooltip
     * @param {boolean} resetPosition - Whether to reset the cached position (default: false)
     */
    _hideTooltip(resetPosition = false) {
        if (!this.tooltip) return;
        
        // Clear any pending timeout
        if (this.tooltipTimeout) {
            clearTimeout(this.tooltipTimeout);
            this.tooltipTimeout = null;
        }
        
        const wasVisible = this.tooltip.classList.contains('show');
        this.tooltip.classList.remove('show');
        this.tooltip.style.pointerEvents = 'none';
        this.currentTooltipGlyph = null;
        this.currentTooltipDocUrl = null;
        
        // Only reset position cache when explicitly requested (e.g., keyboard hidden)
        if (resetPosition) {
            this.tooltipLeftPos = null;
        }
        
        // Recalculate scale if tooltip was visible (wrapper is now narrower)
        if (wasVisible && this.isVisible()) {
            this._updateScale();
        }
    }
    
    /**
     * Convert simple LaTeX math notation to Unicode/HTML
     * Handles common patterns from TinyAPL docs
     */
    _convertLatex(text) {
        if (!text || !text.includes('$')) return text;
        
        // Process LaTeX inside $...$ delimiters
        return text.replace(/\$([^$]+)\$/g, (match, latex) => {
            let result = latex;
            
            // Handle \sqrt[x] y → ˣ√y
            result = result.replace(/\\sqrt\[([^\]]+)\]\s*(\w+)/g, (m, root, arg) => `<sup>${root}</sup>√${arg}`);
            
            // Handle \sqrt y → √y
            result = result.replace(/\\sqrt\s*(\w+)/g, '√$1');
            result = result.replace(/\\sqrt\s*\{([^}]+)\}/g, '√($1)');
            
            // Handle \frac {x} {y} or \frac x y → x/y
            result = result.replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1)/($2)');
            result = result.replace(/\\frac\s*(\w+)\s*(\w+)/g, '$1/$2');
            
            // Handle \binom y x → C(y,x)
            result = result.replace(/\\binom\s*(\w+)\s*(\w+)/g, 'C($1,$2)');
            result = result.replace(/\\binom\s*\{([^}]+)\}\s*\{([^}]+)\}/g, 'C($1,$2)');
            
            // Handle \left| y \right| → |y|
            result = result.replace(/\\left\|([^|]+)\\right\|/g, '|$1|');
            result = result.replace(/\\left\\\|([^|]+)\\right\\\|/g, '|$1|');
            
            // Handle \left\lceil y \right\rceil → ⌈y⌉
            result = result.replace(/\\left\\lceil\s*([^\\]+)\s*\\right\\rceil/g, '⌈$1⌉');
            
            // Handle \left\lfloor y \right\rfloor → ⌊y⌋
            result = result.replace(/\\left\\lfloor\s*([^\\]+)\s*\\right\\rfloor/g, '⌊$1⌋');
            
            // Handle \left[ y \right] → [y] (use non-greedy match to not consume \right)
            result = result.replace(/\\left\[\s*(.+?)\s*\\right\]/g, '[$1]');
            
            // Handle superscripts y^x or y^{expr}
            result = result.replace(/(\w)\^(\w)/g, '$1<sup>$2</sup>');
            result = result.replace(/(\w)\^\{([^}]+)\}/g, '$1<sup>$2</sup>');
            
            // Handle subscripts x_y or x_{expr}
            result = result.replace(/(\w)_(\w)(?![a-zA-Z])/g, '$1<sub>$2</sub>');
            result = result.replace(/(\w)_\{([^}]+)\}/g, '$1<sub>$2</sub>');
            
            // Handle \mathop{\text{...}}(...) → name(...)
            result = result.replace(/\\mathop\{\\text\{([^}]+)\}\}\(([^)]+)\)/g, '$1($2)');
            result = result.replace(/\\mathop\{\\text\{([^}]+)\}\}/g, '$1');
            
            // Handle \text{...}
            result = result.replace(/\\text\{([^}]+)\}/g, '$1');
            
            // Handle \ln y → ln y
            result = result.replace(/\\ln\s*/g, 'ln ');
            
            // Handle \log_x y → log<sub>x</sub> y
            result = result.replace(/\\log_(\w)/g, 'log<sub>$1</sub>');
            result = result.replace(/\\log_\{([^}]+)\}/g, 'log<sub>$1</sub>');
            
            // Handle \max, \min
            result = result.replace(/\\max/g, 'max');
            result = result.replace(/\\min/g, 'min');
            
            // Handle \overline\lor (NOR) and \overline\land (NAND)
            // These need to be before the simple \lor and \land replacements
            result = result.replace(/\\overline\\lor/g, '⍱');  // NOR
            result = result.replace(/\\overline\\land/g, '⍲'); // NAND
            
            // Handle \lor (OR) and \land (AND)
            result = result.replace(/\\lor/g, '∨');
            result = result.replace(/\\land/g, '∧');
            
            // Handle \Im and \Re
            result = result.replace(/\\Im\s*/g, 'Im ');
            result = result.replace(/\\Re\s*/g, 'Re ');
            
            // Handle \operatorname{Arg}
            result = result.replace(/\\operatorname\{([^}]+)\}/g, '$1');
            result = result.replace(/\\mathop\{([^}]+)\}/g, '$1');
            
            // Handle escaped brackets \[ and \] → [ and ]
            result = result.replace(/\\\[/g, '[');
            result = result.replace(/\\\]/g, ']');
            
            // Clean up remaining backslashes from simple commands
            result = result.replace(/\\ /g, ' ');
            
            return result;
        });
    }
    
    /**
     * Wrap inline code snippets with language font styling
     * Detects patterns like r←... and expressions with array glyphs
     */
    _formatInlineCode(text) {
        if (!text || !this.fontFamily) return text;
        
        // APL/array language glyphs that indicate code (excluding common math symbols that appear in prose)
        const codeGlyphs = '←→⊢⊣⍳⍸∊⍷⋷⋵⍴ϼ⍋⍒⌿⍪⊖⍉⊃⊇⌷⍎⍕↗⇂↾⍬∇⋄⍝⎕⍞⁖⍣∙⊞⍤◡◠⍥⌓⌸⌺⍢∵⎊⍨∘⍛⊸⟜⸚«»⇾⇽⫤⫣⊩¨ᐵᑈᑣᑒᓗᓚ⊕⊗∡ℜℑ⧺ⵧ⊥⊤⊲⊴⊵⊳∪∩§↑↓⊂⊆⫇√⸠⌹⍲⍱⩓⩔⨳…⍮‥߹∻⬚○';
        const codeGlyphsRegex = new RegExp(`[${codeGlyphs}]`);
        
        let result = text;
        // Style for inline code: language font + subtle background highlight
        const codeStyle = `font-family: ${this.fontFamily}; background: rgba(128, 128, 128, 0.15); padding: 0.1em 0.25em; border-radius: 3px`;
        
        // Process assignment patterns: r←... (most common code pattern)
        // Note: colon is allowed inside code (e.g. r←⟨x:y⟩, r←[x]F⦋"tolerance":[x]{Gm}⫤y⦌y)
        // since the prose colon always appears before r←, not after it
        result = result.replace(/\br←[^\s.!?,;]+/g, (match) => {
            return `<code style="${codeStyle}">${match}</code>`;
        });
        
        // Process any sequence containing APL glyphs that looks like code
        // Match: optional letter/number, then characters including glyphs, ending with letter/number/glyph
        // Must contain at least one code glyph to be treated as code
        // Only apply to text OUTSIDE existing <code> tags to avoid nesting
        const textOutsideCode = result.replace(/<code[^>]*>[^<]*<\/code>/g, '');
        if (codeGlyphsRegex.test(textOutsideCode)) {
            const exprPattern = new RegExp(
                `(?<![a-zA-Z])` +      // Not preceded by letter (word boundary)
                `([a-zA-Z0-9]?` +      // Optional starting letter/number
                `[a-zA-Z0-9${codeGlyphs}×÷+\\-]+` +  // Characters including glyphs
                `[a-zA-Z0-9${codeGlyphs}])` +  // Must end with letter/number/glyph
                `(?![a-zA-Z])`,        // Not followed by letter (word boundary)
                'g'
            );
            
            // Split by <code> tags, only process non-code segments
            const codeTagPattern = /(<code style="[^"]*">[^<]*<\/code>)/g;
            const parts = result.split(codeTagPattern);
            result = parts.map(part => {
                if (part.startsWith('<code ')) return part;
                return part.replace(exprPattern, (match, expr) => {
                    if (expr.length >= 2 && codeGlyphsRegex.test(expr)) {
                        return `<code style="${codeStyle}">${expr}</code>`;
                    }
                    return match;
                });
            }).join('');
        }
        
        return result;
    }
    
    /**
     * Escape HTML special characters and process LaTeX
     */
    _escapeHtml(text) {
        // First process LaTeX to convert math notations (inside $...$)
        let processed = this._convertLatex(text);
        
        // Handle escaped brackets \[ and \] that appear outside $...$ (e.g., \[x∘\]F)
        processed = processed.replace(/\\\[/g, '[');
        processed = processed.replace(/\\\]/g, ']');
        
        // Convert HTML entities like &nbsp; to regular characters before escaping
        processed = processed.replace(/&nbsp;/g, ' ');
        processed = processed.replace(/&amp;/g, '&');
        processed = processed.replace(/&lt;/g, '<');
        processed = processed.replace(/&gt;/g, '>');
        processed = processed.replace(/&quot;/g, '"');
        
        // Format inline code with language font
        processed = this._formatInlineCode(processed);
        
        // Check if there's any HTML tags we added (from LaTeX/code formatting)
        const hasHtml = /<(sup|sub|code)/.test(processed);
        
        if (hasHtml) {
            // Use placeholders to protect our HTML tags during escaping
            const placeholders = [];
            let placeholderIndex = 0;
            
            const addPlaceholder = (match) => {
                const placeholder = `\x00PH${placeholderIndex++}\x00`;
                placeholders.push(match);
                return placeholder;
            };
            
            // Replace <sup>...</sup> tags with placeholders
            processed = processed.replace(/<sup>([^<]*)<\/sup>/g, addPlaceholder);
            
            // Replace <sub>...</sub> tags with placeholders
            processed = processed.replace(/<sub>([^<]*)<\/sub>/g, addPlaceholder);
            
            // Replace <code style="...">...</code> tags with placeholders
            processed = processed.replace(/<code style="[^"]*">([^<]*)<\/code>/g, addPlaceholder);
            
            // Escape remaining HTML
            const div = document.createElement('div');
            div.textContent = processed;
            let escaped = div.innerHTML;
            
            // Restore placeholders with original HTML
            placeholders.forEach((html, i) => {
                escaped = escaped.replace(`\x00PH${i}\x00`, html);
            });
            
            return escaped;
        }
        
        const div = document.createElement('div');
        div.textContent = processed;
        return div.innerHTML;
    }
    
    /**
     * Add hover handlers to a glyph element
     */
    _addHoverHandlers(element, glyph) {
        if (!this.glyphDocs || !this.glyphDocs[glyph]) return;
        
        element.style.cursor = 'help';
        
        element.addEventListener('mouseenter', () => {
            // Don't show hover tooltip when search is active
            if (this.searchVisible) return;
            this._showTooltip(glyph, element);
        });
        
        // Note: We don't hide on mouseleave - tooltip stays until hovering another glyph
        // This provides a better UX for reading documentation
    }
    
    /**
     * Add click handler to a glyph element for typing the glyph
     * Calls onGlyphClick callback, hides keyboard, and focuses back to editor
     */
    _addClickHandler(element, glyph) {
        if (!this.onGlyphClick) return;
        
        element.style.cursor = 'pointer';
        
        element.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.onGlyphClick(glyph);
            this.hide();
        });
    }
    
    /**
     * Position labels with leader lines surrounding all four sides of the popup
     * For keyboard view: top row -> above, bottom row -> below, middle rows -> left/right
     * For category view: use angle-based positioning
     */
    _updateLeaderLines() {
        if (!this.namesOverlay || !this.glyphNames || !this.isVisible()) return;
        
        // Clear existing content
        this.namesOverlay.innerHTML = '';
        
        // Clear previous search highlights
        this.overlay.querySelectorAll('.array-keyboard-key.search-match, .array-keyboard-glyph.search-match').forEach(el => {
            el.classList.remove('search-match');
        });
        
        // Create SVG for lines
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        this.namesOverlay.appendChild(svg);
        
        // Collect all glyphs that need labels
        const glyphElements = [];
        
        // Track keys that match the search filter
        const matchingKeys = new Set();
        
        // Helper function to check if name matches search filter (fuzzy)
        // Also checks doc labels (monad/dyad names and overload names)
        const matchesFilter = (name, keyEl = null, glyph = null) => {
            if (!this.searchFilter) return true;
            const searchLower = this.searchFilter.toLowerCase();
            
            // Check glyphNames label
            let matches = name.toLowerCase().includes(searchLower);
            
            // Also check doc labels if we have docs
            if (!matches && glyph && this.glyphDocs && this.glyphDocs[glyph]) {
                const doc = this.glyphDocs[glyph];
                
                // Check monad/dyad names
                if (doc.monad && doc.monad.name) {
                    matches = matches || doc.monad.name.toLowerCase().includes(searchLower);
                }
                if (doc.dyad && doc.dyad.name) {
                    matches = matches || doc.dyad.name.toLowerCase().includes(searchLower);
                }
                
                // Check overload names (for TinyAPL-style docs)
                if (doc.overloads) {
                    for (const overload of doc.overloads) {
                        if (overload.name && overload.name.toLowerCase().includes(searchLower)) {
                            matches = true;
                            break;
                        }
                    }
                }
                
                // Check simple name (for Uiua-style docs)
                if (doc.name && doc.name.toLowerCase().includes(searchLower)) {
                    matches = true;
                }
            }
            
            if (matches && keyEl) {
                matchingKeys.add(keyEl);
            }
            return matches;
        };
        
        if (this.displayMode === 'category') {
            // Category view: get all glyph divs
            this.overlay.querySelectorAll('.array-keyboard-glyph').forEach(el => {
                const glyph = el.textContent.trim();
                if (this.glyphNames[glyph]) {
                    const name = this.glyphNames[glyph];
                    if (matchesFilter(name, el, glyph)) {
                        glyphElements.push({ el, glyph, name });
                    }
                }
            });
        } else {
            // Keyboard view: get symbols from keys, track which row they're in
            const rows = this.overlay.querySelectorAll('.array-keyboard-row');
            const totalRows = rows.length;
            
            rows.forEach((rowEl, rowIndex) => {
                rowEl.querySelectorAll('.array-keyboard-key').forEach(keyEl => {
                    // Check for standard layout elements
                    const symbolEl = keyEl.querySelector('.array-keyboard-symbol');
                    const shiftSymbolEl = keyEl.querySelector('.array-keyboard-shift-symbol');
                    
                    // Check for quadrant layout elements (4-quadrant and 6-quadrant)
                    const quadrantGlyphs = keyEl.querySelectorAll('.array-keyboard-quadrant-glyph, .array-keyboard-hexquadrant-glyph');
                    
                    if (symbolEl) {
                        const glyph = symbolEl.textContent.trim();
                        if (glyph && this.glyphNames[glyph]) {
                            const name = this.glyphNames[glyph];
                            if (matchesFilter(name, keyEl, glyph)) {
                                glyphElements.push({ 
                                    el: symbolEl, 
                                    glyph, 
                                    name, 
                                    isShifted: false,
                                    rowIndex,
                                    totalRows
                                });
                            }
                        }
                    }
                    if (shiftSymbolEl) {
                        const glyph = shiftSymbolEl.textContent.trim();
                        if (glyph && this.glyphNames[glyph]) {
                            const name = this.glyphNames[glyph];
                            if (matchesFilter(name, keyEl, glyph)) {
                                glyphElements.push({ 
                                    el: shiftSymbolEl, 
                                    glyph, 
                                    name, 
                                    isShifted: true,
                                    rowIndex,
                                    totalRows
                                });
                            }
                        }
                    }
                    
                    // Process quadrant glyphs (4-quadrant and 6-quadrant)
                    quadrantGlyphs.forEach(quadEl => {
                        const glyph = quadEl.textContent.trim();
                        if (glyph && this.glyphNames[glyph]) {
                            const name = this.glyphNames[glyph];
                            if (matchesFilter(name, keyEl, glyph)) {
                                // Determine if shifted based on position class (top row = shifted)
                                const isShifted = quadEl.classList.contains('top-left') || 
                                                  quadEl.classList.contains('top-center') ||
                                                  quadEl.classList.contains('top-right');
                                glyphElements.push({ 
                                    el: quadEl, 
                                    glyph, 
                                    name, 
                                    isShifted,
                                    rowIndex,
                                    totalRows
                                });
                            }
                        }
                    });
                });
            });
        }
        
        // Apply search highlights to matching keys
        if (this.searchFilter) {
            matchingKeys.forEach(keyEl => {
                keyEl.classList.add('search-match');
            });
        }
        
        if (glyphElements.length === 0) {
            // Hide tooltip if no results
            this._hideTooltip();
            return;
        }
        
        // Show tooltip when search narrows to a single result
        if (this.searchFilter && glyphElements.length === 1 && this.glyphDocs) {
            const singleResult = glyphElements[0];
            const doc = this.glyphDocs[singleResult.glyph];
            
            // Determine which section (monad/dyad) matches the search term
            let filterSection = null;
            if (doc && (doc.monad || doc.dyad)) {
                const searchLower = this.searchFilter.toLowerCase();
                const monadMatches = doc.monad && doc.monad.name && 
                    doc.monad.name.toLowerCase().includes(searchLower);
                const dyadMatches = doc.dyad && doc.dyad.name && 
                    doc.dyad.name.toLowerCase().includes(searchLower);
                
                // Only filter if exactly one section matches
                if (monadMatches && !dyadMatches) {
                    filterSection = 'monad';
                } else if (dyadMatches && !monadMatches) {
                    filterSection = 'dyad';
                }
                // If both match or neither match, show both (filterSection stays null)
            }
            
            this._showTooltip(singleResult.glyph, singleResult.el, filterSection);
            // Don't draw leader lines when showing hover doc for single result
            return;
        } else {
            // Hide tooltip when: no search filter, multiple results, or no docs
            this._hideTooltip();
        }
        
        // Calculate dynamic font size based on number of results
        // Fewer results = larger font for better readability
        const baseFontSize = 19.25;  // Scaled 1.75x from 11
        const maxFontSize = 31.5;    // Scaled 1.75x from 18
        const maxResultsForScaling = 20; // Start scaling when below this many results
        
        let dynamicFontSize = baseFontSize;
        if (this.searchFilter && glyphElements.length <= maxResultsForScaling) {
            // Scale from baseFontSize (at maxResultsForScaling) to maxFontSize (at 1 result)
            const scaleFactor = 1 - (glyphElements.length - 1) / (maxResultsForScaling - 1);
            dynamicFontSize = baseFontSize + (maxFontSize - baseFontSize) * Math.max(0, scaleFactor);
        }
        
        // Get overlay bounds for positioning
        const overlayRect = this.overlay.getBoundingClientRect();
        const margin = 43.75;  // Scaled 1.75x from 25
        // Scale label height proportionally with font size
        const baseLabelHeight = 35;  // Scaled 1.75x from 20
        const labelHeight = baseLabelHeight * (dynamicFontSize / baseFontSize);
        
        // Determine which side each glyph's label should go to
        const centerX = overlayRect.left + overlayRect.width / 2;
        const centerY = overlayRect.top + overlayRect.height / 2;
        
        const labels = glyphElements.map(item => {
            const rect = item.el.getBoundingClientRect();
            const glyphCenterX = rect.left + rect.width / 2;
            const glyphCenterY = rect.top + rect.height / 2;
            
            // Estimate label width based on name length (will be measured after creation)
            // Scale with dynamic font size
            const fontScale = dynamicFontSize / baseFontSize;
            const estimatedLabelWidth = (item.name.length * 12.25 + 21) * fontScale;  // Scaled 1.75x from 7 and 12
            
            let side;
            
            if (this.displayMode === 'category') {
                // Category view: use angle-based positioning
                const dx = glyphCenterX - centerX;
                const dy = glyphCenterY - centerY;
                const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                
                if (angle >= -45 && angle < 45) {
                    side = 'right';
                } else if (angle >= 45 && angle < 135) {
                    side = 'bottom';
                } else if (angle >= -135 && angle < -45) {
                    side = 'top';
                } else {
                    side = 'left';
                }
            } else {
                // Keyboard view: use row-based positioning
                // Row 0 (number row) -> top
                // Row 1-2 (QWERTY + home row) -> left/right based on X position
                // Row 3-4 (ZXCV row + space bar) -> bottom
                const rowIndex = item.rowIndex;
                const totalRows = item.totalRows;
                
                if (rowIndex === 0) {
                    // Number row only -> labels above
                    side = 'top';
                } else if (rowIndex >= totalRows - 2) {
                    // Bottom two rows -> labels below
                    side = 'bottom';
                } else {
                    // QWERTY and home rows -> left/right based on position
                    // Split at 60% to put more labels on the left
                    const splitPoint = overlayRect.left + overlayRect.width * 0.6;
                    side = glyphCenterX < splitPoint ? 'left' : 'right';
                }
            }
            
            return {
                ...item,
                glyphX: glyphCenterX,
                glyphY: glyphCenterY,
                labelWidth: estimatedLabelWidth,
                side
            };
        });
        
        // Group labels by side
        const sides = {
            top: labels.filter(l => l.side === 'top').sort((a, b) => a.glyphX - b.glyphX),
            right: labels.filter(l => l.side === 'right').sort((a, b) => a.glyphY - b.glyphY),
            bottom: labels.filter(l => l.side === 'bottom').sort((a, b) => a.glyphX - b.glyphX),
            left: labels.filter(l => l.side === 'left').sort((a, b) => a.glyphY - b.glyphY)
        };
        
        // Cap left and right sides at 13 labels each
        // Overflow goes to top or bottom based on which is closer
        const maxSideLabels = 13;
        const overflowToTopOrBottom = (labelGroup, sideName) => {
            if (labelGroup.length <= maxSideLabels) return;
            
            // Sort by distance from vertical center - keep the middle ones, overflow the edges
            const centerY = overlayRect.top + overlayRect.height / 2;
            labelGroup.sort((a, b) => Math.abs(a.glyphY - centerY) - Math.abs(b.glyphY - centerY));
            
            // Keep the first maxSideLabels (closest to center)
            const overflow = labelGroup.splice(maxSideLabels);
            
            // Move overflow to top or bottom based on Y position
            overflow.forEach(item => {
                if (item.glyphY < centerY) {
                    item.side = 'top';
                    sides.top.push(item);
                } else {
                    item.side = 'bottom';
                    sides.bottom.push(item);
                }
            });
            
            // Re-sort the side group by Y
            labelGroup.sort((a, b) => a.glyphY - b.glyphY);
        };
        
        overflowToTopOrBottom(sides.left, 'left');
        overflowToTopOrBottom(sides.right, 'right');
        
        // Rebalance top and bottom by total label width (character count as proxy)
        // This helps balance the number of visual rows/tiers on each side
        const getLabelWidth = (labelGroup) => labelGroup.reduce((sum, l) => sum + l.labelWidth, 0);
        
        const rebalanceTopBottom = () => {
            // Keep rebalancing until roughly equal (within 5% tolerance)
            const tolerance = 0.05;
            let iterations = 0;
            const maxIterations = 50;
            
            while (iterations < maxIterations) {
                const topWidth = getLabelWidth(sides.top);
                const bottomWidth = getLabelWidth(sides.bottom);
                const total = topWidth + bottomWidth;
                if (total === 0) break;
                
                const topRatio = topWidth / total;
                
                // If balanced enough, stop
                if (Math.abs(topRatio - 0.5) <= tolerance) break;
                
                if (topRatio > 0.5 + tolerance && sides.top.length > 1) {
                    // Top is heavier, move a label to bottom
                    // Pick the label closest to the bottom (highest Y glyph position)
                    sides.top.sort((a, b) => b.glyphY - a.glyphY);
                    const toMove = sides.top.shift();
                    toMove.side = 'bottom';
                    sides.bottom.push(toMove);
                } else if (topRatio < 0.5 - tolerance && sides.bottom.length > 1) {
                    // Bottom is heavier, move a label to top
                    // Pick the label closest to the top (lowest Y glyph position)
                    sides.bottom.sort((a, b) => a.glyphY - b.glyphY);
                    const toMove = sides.bottom.shift();
                    toMove.side = 'top';
                    sides.top.push(toMove);
                } else {
                    break;
                }
                
                iterations++;
            }
        };
        
        rebalanceTopBottom();
        
        // Re-sort top and bottom by X after rebalancing
        sides.top.sort((a, b) => a.glyphX - b.glyphX);
        sides.bottom.sort((a, b) => a.glyphX - b.glyphX);
        
        // Position labels on each side with multiple tiers, balanced by width
        const positionHorizontalLabels = (labelGroup, isTop) => {
            if (labelGroup.length === 0) return;
            
            const availableWidth = overlayRect.width + 525;  // Scaled 1.75x from 300
            const startX = overlayRect.left - 262.5;  // Scaled 1.75x from 150
            const minSpacing = 10.5;  // Scaled 1.75x from 6
            const tierHeight = labelHeight + 14;  // Scaled 1.75x from 8
            
            // Calculate total width needed (including spacing)
            let totalWidth = 0;
            labelGroup.forEach(item => totalWidth += item.labelWidth + minSpacing);
            
            // Determine number of tiers needed
            const numTiers = Math.max(1, Math.ceil(totalWidth / availableWidth));
            const targetWidthPerTier = totalWidth / numTiers;
            
            // Assign items to tiers, balancing by width
            let tiers = [];
            for (let i = 0; i < numTiers; i++) {
                tiers.push({ items: [], width: 0 });
            }
            
            // Sort labels by X position for better visual coherence
            const sortedLabels = [...labelGroup].sort((a, b) => a.glyphX - b.glyphX);
            
            // Distribute labels to tiers, trying to balance width
            sortedLabels.forEach(item => {
                const itemWidth = item.labelWidth + minSpacing;
                
                // Find the tier with the least width that won't exceed target too much
                let bestTier = 0;
                let bestScore = Infinity;
                
                for (let t = 0; t < numTiers; t++) {
                    const newWidth = tiers[t].width + itemWidth;
                    const score = Math.abs(newWidth - targetWidthPerTier) + t * 0.1;
                    if (tiers[t].width < availableWidth && score < bestScore) {
                        bestScore = score;
                        bestTier = t;
                    }
                }
                
                if (bestScore === Infinity) {
                    bestTier = tiers.reduce((minIdx, tier, idx, arr) => 
                        tier.width < arr[minIdx].width ? idx : minIdx, 0);
                }
                
                tiers[bestTier].items.push(item);
                tiers[bestTier].width += itemWidth;
            });
            
            // Remove empty tiers
            tiers = tiers.filter(tier => tier.items.length > 0);
            
            // Merge single-item tiers into adjacent tiers
            while (tiers.some(t => t.items.length === 1) && tiers.length > 1) {
                const singleIdx = tiers.findIndex(t => t.items.length === 1);
                if (singleIdx === -1) break;
                
                const singleTier = tiers[singleIdx];
                // Merge with adjacent tier (prefer the one with less width)
                let targetIdx;
                if (singleIdx === 0) {
                    targetIdx = 1;
                } else if (singleIdx === tiers.length - 1) {
                    targetIdx = singleIdx - 1;
                } else {
                    // Pick the neighbor with less width
                    targetIdx = tiers[singleIdx - 1].width <= tiers[singleIdx + 1].width 
                        ? singleIdx - 1 : singleIdx + 1;
                }
                
                // Move the single item to target tier
                tiers[targetIdx].items.push(...singleTier.items);
                tiers[targetIdx].width += singleTier.width;
                tiers.splice(singleIdx, 1);
            }
            
            // Sort items within each tier by X position
            tiers.forEach(tier => tier.items.sort((a, b) => a.glyphX - b.glyphX));
            
            // Sort tiers: for top, put shortest tier first (at top); for bottom, put shortest tier last (at bottom)
            tiers.sort((a, b) => a.width - b.width);
            if (!isTop) {
                tiers.reverse();
            }
            
            const actualNumTiers = tiers.length;
            
            // Position labels
            tiers.forEach((tier, tierIdx) => {
                tier.items.forEach(item => {
                    // Base Y position with tier offset
                    if (isTop) {
                        item.labelY = overlayRect.top - margin - labelHeight - (actualNumTiers - 1 - tierIdx) * tierHeight;
                    } else {
                        item.labelY = overlayRect.bottom + margin + tierIdx * tierHeight;
                    }
                    
                    // Initial X based on glyph position
                    const relativeX = (item.glyphX - overlayRect.left) / overlayRect.width;
                    item.labelX = overlayRect.left + relativeX * overlayRect.width - item.labelWidth / 2;
                });
                
                // Resolve collisions within tier
                for (let i = 1; i < tier.items.length; i++) {
                    const prev = tier.items[i - 1];
                    const curr = tier.items[i];
                    const prevRight = prev.labelX + prev.labelWidth;
                    if (curr.labelX < prevRight + minSpacing) {
                        curr.labelX = prevRight + minSpacing;
                    }
                }
                
                // Calculate actual tier width after collision resolution
                if (tier.items.length > 0) {
                    const first = tier.items[0];
                    const last = tier.items[tier.items.length - 1];
                    const actualTierWidth = (last.labelX + last.labelWidth) - first.labelX;
                    
                    // Center the tier within available width
                    const centerX = overlayRect.left + overlayRect.width / 2;
                    const tierCenterX = first.labelX + actualTierWidth / 2;
                    const centerShift = centerX - tierCenterX;
                    
                    tier.items.forEach(item => item.labelX += centerShift);
                    
                    // Clamp to bounds if needed
                    const newFirst = tier.items[0];
                    const newLast = tier.items[tier.items.length - 1];
                    
                    if (newFirst.labelX < startX) {
                        const shift = startX - newFirst.labelX;
                        tier.items.forEach(item => item.labelX += shift);
                    }
                    if (newLast.labelX + newLast.labelWidth > startX + availableWidth) {
                        const shift = (newLast.labelX + newLast.labelWidth) - (startX + availableWidth);
                        tier.items.forEach(item => item.labelX -= shift);
                    }
                }
            });
        };
        
        const positionVerticalLabels = (labelGroup, isLeft) => {
            if (labelGroup.length === 0) return;
            
            const baseX = isLeft ? overlayRect.left - margin : overlayRect.right + margin;
            
            // Use fixed spacing regardless of label count
            const fixedSpacing = labelHeight + 14;  // Scaled 1.75x from 8
            const totalHeight = (labelGroup.length - 1) * fixedSpacing;
            // Center vertically but shift up a bit
            const groupStartY = overlayRect.top + (overlayRect.height - totalHeight) / 2 - 17.5;  // Scaled 1.75x from 10
            
            const startY = overlayRect.top - 52.5;  // Scaled 1.75x from 30
            const maxY = overlayRect.bottom + 52.5;  // Scaled 1.75x from 30
            
            labelGroup.forEach((item, i) => {
                item.labelY = groupStartY + i * fixedSpacing;
                // For left labels, store the right edge position (baseX)
                // For right labels, store the left edge position (baseX)
                item.labelBaseX = baseX;
            });
            
            // Ensure we don't overflow top
            if (labelGroup.length > 0 && labelGroup[0].labelY < startY) {
                const shift = startY - labelGroup[0].labelY;
                labelGroup.forEach(l => l.labelY += shift);
            }
            
            // Ensure we don't overflow bottom
            if (labelGroup.length > 0) {
                const last = labelGroup[labelGroup.length - 1];
                if (last.labelY > maxY) {
                    const overflow = last.labelY - maxY;
                    labelGroup.forEach(l => l.labelY -= overflow);
                }
            }
        };
        
        positionHorizontalLabels(sides.top, true);
        positionHorizontalLabels(sides.bottom, false);
        positionVerticalLabels(sides.left, true);
        positionVerticalLabels(sides.right, false);
        
        // Create labels first, then measure and position, then create leader lines
        const allLabels = [...sides.top, ...sides.right, ...sides.bottom, ...sides.left];
        const labelElements = [];
        
        // First pass: create all labels with visibility hidden to measure actual widths
        allLabels.forEach(item => {
            const label = document.createElement('div');
            label.className = `array-keyboard-name-label ${this._getNameLabelSyntaxClass(item.glyph)}`;
            label.textContent = item.name;
            label.style.visibility = 'hidden';
            label.style.position = 'absolute';
            label.style.top = `${item.labelY}px`;
            // Apply dynamic font size based on number of results
            if (dynamicFontSize !== baseFontSize) {
                label.style.fontSize = `${dynamicFontSize}px`;
                // Scale padding proportionally (base values match CSS: 4px 11px, scaled from 2px 6px)
                const paddingScale = dynamicFontSize / baseFontSize;
                label.style.padding = `${4 * paddingScale}px ${11 * paddingScale}px`;
            }
            
            // For horizontal labels, use the pre-calculated labelX
            // For vertical labels, we'll adjust after measuring
            if (item.side === 'top' || item.side === 'bottom') {
                label.style.left = `${item.labelX}px`;
            } else {
                // Temporarily position for measurement
                label.style.left = '0px';
            }
            
            this.namesOverlay.appendChild(label);
            labelElements.push({ label, item });
        });
        
        // Second pass: measure actual widths and reposition left/right labels
        labelElements.forEach(({ label, item }) => {
            const actualWidth = label.getBoundingClientRect().width;
            item.actualWidth = actualWidth;
            
            if (item.side === 'left') {
                // Position so right edge aligns with baseX
                item.labelX = item.labelBaseX - actualWidth;
                label.style.left = `${item.labelX}px`;
            } else if (item.side === 'right') {
                // Position so left edge aligns with baseX
                item.labelX = item.labelBaseX;
                label.style.left = `${item.labelX}px`;
            }
            
            // Make visible
            label.style.visibility = 'visible';
        });
        
        // Third pass: create leader lines using actual measured widths
        labelElements.forEach(({ label, item }) => {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            line.setAttribute('class', 'array-keyboard-leader-line');
            
            const startX = item.glyphX;
            const startY = item.glyphY;
            const actualWidth = item.actualWidth || item.labelWidth;
            
            // Calculate endpoint based on side
            let endX, endY, d;
            const labelCenterX = item.labelX + actualWidth / 2;
            const labelCenterY = item.labelY + labelHeight / 2;
            
            // Control point distances scaled 1.75x
            const verticalCurve = 52.5;  // Scaled from 30
            const horizontalCurve = 70;   // Scaled from 40
            
            switch (item.side) {
                case 'top':
                    endX = labelCenterX;
                    endY = item.labelY + labelHeight;
                    d = `M ${startX} ${startY} C ${startX} ${startY - verticalCurve}, ${endX} ${endY + verticalCurve}, ${endX} ${endY}`;
                    break;
                case 'bottom':
                    endX = labelCenterX;
                    endY = item.labelY;
                    d = `M ${startX} ${startY} C ${startX} ${startY + verticalCurve}, ${endX} ${endY - verticalCurve}, ${endX} ${endY}`;
                    break;
                case 'left':
                    // Connect to right edge of label
                    endX = item.labelX + actualWidth;
                    endY = labelCenterY;
                    d = `M ${startX} ${startY} C ${startX - horizontalCurve} ${startY}, ${endX + horizontalCurve} ${endY}, ${endX} ${endY}`;
                    break;
                case 'right':
                    // Connect to left edge of label
                    endX = item.labelX;
                    endY = labelCenterY;
                    d = `M ${startX} ${startY} C ${startX + horizontalCurve} ${startY}, ${endX - horizontalCurve} ${endY}, ${endX} ${endY}`;
                    break;
            }
            
            line.setAttribute('d', d);
            svg.appendChild(line);
        });
    }
    
    /**
     * Show names overlay with leader lines
     */
    showNames() {
        if (!this.namesOverlay || !this.glyphNames) return;
        
        this._updateLeaderLines();
        this.namesOverlay.classList.add('show');
        this.namesVisible = true;
    }
    
    /**
     * Hide names overlay
     */
    hideNames() {
        if (!this.namesOverlay) return;
        
        this.namesOverlay.classList.remove('show');
        this.namesVisible = false;
        this.hideSearch();
        
        // Clear search highlights from keys and glyphs
        this.overlay.querySelectorAll('.array-keyboard-key.search-match, .array-keyboard-glyph.search-match').forEach(el => {
            el.classList.remove('search-match');
        });
    }
    
    /**
     * Create the search input element
     */
    _createSearchInput() {
        if (this.searchInput) return;
        
        const container = document.createElement('div');
        container.className = 'array-keyboard-search-container';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'array-keyboard-search-input';
        input.placeholder = 'Filter names...';
        input.autocomplete = 'off';
        input.spellcheck = false;
        
        // Filter as user types
        input.addEventListener('input', () => {
            this.searchFilter = input.value.toLowerCase();
            this._updateLeaderLines();
        });
        
        const hint = document.createElement('div');
        hint.className = 'array-keyboard-search-hint';
        hint.textContent = 'ESC to close';
        
        container.appendChild(input);
        container.appendChild(hint);
        this.container.appendChild(container);
        
        this.searchInput = input;
        this.searchContainer = container;
    }
    
    /**
     * Show search input
     */
    showSearch(initialChar = '') {
        // Clear arrow navigation when entering search mode
        this._clearNavSelection();
        
        // Show names first if not already visible
        if (!this.namesVisible) {
            this.showNames();
        }
        
        this._createSearchInput();
        this.searchContainer.classList.add('show');
        this.searchVisible = true;
        this.searchInput.value = initialChar;
        this.searchFilter = initialChar.toLowerCase();
        this.searchInput.focus();
        
        // Update leader lines if there's an initial character
        if (initialChar) {
            this._updateLeaderLines();
        }
    }
    
    /**
     * Hide search input
     */
    hideSearch() {
        if (!this.searchContainer) return;
        
        this.searchContainer.classList.remove('show');
        this.searchVisible = false;
        this.searchFilter = '';
        if (this.searchInput) {
            this.searchInput.value = '';
        }
        // Re-render without filter
        if (this.namesVisible) {
            this._updateLeaderLines();
        }
    }
    
    /**
     * Toggle search input
     */
    toggleSearch() {
        if (this.searchVisible) {
            this.hideSearch();
        } else {
            this.showSearch();
        }
    }
    
    /**
     * Toggle names overlay visibility
     */
    toggleNames() {
        if (this.namesVisible) {
            this.hideNames();
        } else {
            this.showNames();
        }
    }
    
    /**
     * Check if names are currently visible
     */
    areNamesVisible() {
        return this.namesVisible;
    }
    
    /**
     * Setup keyboard shortcuts
     */
    _setupKeyboardShortcuts() {
        this.keydownHandler = (e) => {
            // Only respond if enabled
            if (!this.enabled) return;
            // Let focused buttons and links keep their native activation keys.
            if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a')) return;
            
            // Don't intercept if search input is focused
            if (this.searchInput && document.activeElement === this.searchInput) {
                // Ctrl+K to hide everything (keyboard, search, names, tooltip)
                if (e.ctrlKey && (e.key === 'k' || e.key === 'K')) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.hide();
                    return;
                }
                // Ctrl+Shift+H to hide everything and let the app show help
                if (!e.isComposing && e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === 'h') {
                    this.hide();
                    // Don't prevent default - let help screen toggle in index.html
                }
                // ESC to close search
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.hideSearch();
                    return;
                }
                // Stop space from triggering external handlers (like focusing code editor)
                if (e.key === ' ') {
                    e.stopPropagation();
                }
                // Let other keys go through to the search input
                return;
            }
            
            // Ctrl+toggleKey to toggle keyboard visibility
            if (e.ctrlKey && (e.key === this.toggleKey || e.key === this.toggleKey.toUpperCase())) {
                e.preventDefault();
                e.stopPropagation();
                this.toggle();
                return;
            }
            
            // Only handle remaining shortcuts if keyboard is visible
            if (!this.isVisible()) return;
            
            // F1 to open full docs for current tooltip
            if (e.key === 'F1' && this.currentTooltipDocUrl) {
                e.preventDefault();
                e.stopPropagation();
                window.open(this.currentTooltipDocUrl, '_blank', 'noopener');
                return;
            }
            
            // Ctrl+K to hide everything (keyboard, search, names, tooltip)
            if (e.ctrlKey && (e.key === 'k' || e.key === 'K')) {
                e.preventDefault();
                e.stopPropagation();
                this.hide();
                return;
            }
            
            // Ctrl+Shift+H to hide everything and let the app show help
            if (!e.isComposing && e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === 'h') {
                this.hide();
                // Don't prevent default - let help screen toggle in index.html
            }
            
            // 's' to toggle search (also shows names if not visible)
            if ((e.key === 's' || e.key === 'S') && this.glyphNames && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                e.stopPropagation();
                this.toggleSearch();
                return;
            }
            
            // Any letter key (a-z) when search not visible - auto-show search with that letter
            if (!this.searchVisible && e.key.length === 1 && /^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                e.stopPropagation();
                this.showSearch(e.key);
                return;
            }
            
            // Space key: if search is visible, focus search input and let space through
            // Otherwise prevent it from affecting hidden elements
            if (e.key === ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) {
                if (this.searchVisible && this.searchInput) {
                    // Focus search input and let space be typed there
                    this.searchInput.focus();
                    // Don't prevent - let the space go through to the now-focused input
                    return;
                }
                // Prevent space from affecting hidden code editor
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            
            // Arrow key navigation (works in both keyboard and category modes)
            // Don't intercept Ctrl+Arrow - that's used for language switching
            // Disabled when labels are showing (namesVisible)
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && 
                !this.searchVisible && !this.namesVisible &&
                !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                e.stopPropagation();
                this._handleArrowNavigation(e.key);
                return;
            }
            
            // Shift key: cycle through glyphs on current key (only in keyboard/tinyapl mode during nav)
            // Disabled when labels are showing (namesVisible)
            if (e.key === 'Shift' && this.navActive && (this.displayMode === 'keyboard' || this.displayMode === 'tinyapl') && 
                !this.searchVisible && !this.namesVisible && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                e.stopPropagation();
                this._cycleNavGlyph();
                return;
            }
            
            // ESC to close (search first, then names, then nav, then keyboard)
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                if (this.searchVisible) {
                    this.hideSearch();
                } else if (this.navActive) {
                    this._clearNavSelection();
                } else if (this.namesVisible) {
                    this.hideNames();
                } else {
                    this.hide();
                }
                return;
            }
        };
        
        document.addEventListener('keydown', this.keydownHandler, true);
    }
    
    /**
     * Handle arrow key navigation between keys
     * @param {string} key - Arrow key pressed (ArrowUp, ArrowDown, ArrowLeft, ArrowRight)
     */
    _handleArrowNavigation(key) {
        if (this.displayMode === 'keyboard' || this.displayMode === 'tinyapl') {
            this._handleKeyboardNavigation(key);
        } else {
            this._handleCategoryNavigation(key);
        }
    }
    
    /**
     * Handle arrow navigation in keyboard mode (rows of keys)
     */
    _handleKeyboardNavigation(key) {
        // Get all key elements
        const rows = this.overlay.querySelectorAll('.array-keyboard-row');
        if (rows.length === 0) return;
        
        // Initialize navigation if not active
        if (!this.navActive || this.navRow === null) {
            // Start at a sensible default position (first row, middle key)
            this.navRow = 0;
            this.navCol = Math.floor(rows[0].querySelectorAll('.array-keyboard-key').length / 2);
            this.navGlyphIndex = 0;
            this.navActive = true;
            this._updateNavSelection();
            return;
        }
        
        const currentRowKeys = rows[this.navRow].querySelectorAll('.array-keyboard-key');
        const currentKeyEl = currentRowKeys[this.navCol];
        
        let newRow = this.navRow;
        let newCol = this.navCol;
        
        switch (key) {
            case 'ArrowLeft':
                newCol = Math.max(0, this.navCol - 1);
                break;
            case 'ArrowRight':
                newCol = Math.min(currentRowKeys.length - 1, this.navCol + 1);
                break;
            case 'ArrowUp':
                if (this.navRow > 0) {
                    newRow = this.navRow - 1;
                    newCol = this._findClosestKeyInRow(rows, newRow, currentKeyEl);
                }
                break;
            case 'ArrowDown':
                if (this.navRow < rows.length - 1) {
                    newRow = this.navRow + 1;
                    newCol = this._findClosestKeyInRow(rows, newRow, currentKeyEl);
                }
                break;
        }
        
        if (newRow !== this.navRow || newCol !== this.navCol) {
            this.navRow = newRow;
            this.navCol = newCol;
            this.navGlyphIndex = 0; // Reset glyph index when moving to new key
            this._updateNavSelection();
        }
    }
    
    /**
     * Handle arrow navigation in category mode (grid of glyphs)
     */
    _handleCategoryNavigation(key) {
        // Get all glyph elements
        const glyphs = this.overlay.querySelectorAll('.array-keyboard-glyph');
        if (glyphs.length === 0) return;
        
        // Initialize navigation if not active - use flat index for category mode
        if (!this.navActive || this.navCol === null) {
            // Start at a sensible default position (first glyph)
            this.navRow = 0; // Not used in category mode but keep for consistency
            this.navCol = 0; // Used as flat index in category mode
            this.navActive = true;
            this._updateNavSelection();
            return;
        }
        
        const currentGlyph = glyphs[this.navCol];
        if (!currentGlyph) return;
        
        const newIndex = this._findClosestGlyph(glyphs, this.navCol, key);
        
        if (newIndex !== this.navCol) {
            this.navCol = newIndex;
            this._updateNavSelection();
        }
    }
    
    /**
     * Find the closest glyph in the given direction (for category mode)
     * @param {NodeList} glyphs - All glyph elements
     * @param {number} currentIndex - Current glyph index
     * @param {string} direction - Arrow key direction
     * @returns {number} New glyph index
     */
    _findClosestGlyph(glyphs, currentIndex, direction) {
        const current = glyphs[currentIndex];
        const currentRect = current.getBoundingClientRect();
        const currentCenterX = currentRect.left + currentRect.width / 2;
        const currentCenterY = currentRect.top + currentRect.height / 2;
        
        let bestIndex = currentIndex;
        let bestDistance = Infinity;
        
        glyphs.forEach((glyph, index) => {
            if (index === currentIndex) return;
            
            const rect = glyph.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            
            const dx = centerX - currentCenterX;
            const dy = centerY - currentCenterY;
            
            // Check if glyph is in the right direction
            let isValidDirection = false;
            switch (direction) {
                case 'ArrowLeft':
                    isValidDirection = dx < -5 && Math.abs(dy) < rect.height * 0.8;
                    break;
                case 'ArrowRight':
                    isValidDirection = dx > 5 && Math.abs(dy) < rect.height * 0.8;
                    break;
                case 'ArrowUp':
                    isValidDirection = dy < -5;
                    break;
                case 'ArrowDown':
                    isValidDirection = dy > 5;
                    break;
            }
            
            if (!isValidDirection) return;
            
            // Calculate distance with preference for primary direction
            let distance;
            if (direction === 'ArrowLeft' || direction === 'ArrowRight') {
                distance = Math.abs(dx) + Math.abs(dy) * 3; // Prefer horizontal alignment
            } else {
                distance = Math.abs(dy) + Math.abs(dx) * 0.5; // Allow some horizontal drift for up/down
            }
            
            if (distance < bestDistance) {
                bestDistance = distance;
                bestIndex = index;
            }
        });
        
        return bestIndex;
    }
    
    /**
     * Find the closest key in a target row based on horizontal position
     * @param {NodeList} rows - All row elements
     * @param {number} targetRow - Row index to search
     * @param {HTMLElement} currentKeyEl - Current key element to match position
     * @returns {number} Column index of closest key
     */
    _findClosestKeyInRow(rows, targetRow, currentKeyEl) {
        const targetRowKeys = rows[targetRow].querySelectorAll('.array-keyboard-key');
        if (targetRowKeys.length === 0) return 0;
        
        // Get the center X position of the current key
        const currentRect = currentKeyEl.getBoundingClientRect();
        const currentCenterX = currentRect.left + currentRect.width / 2;
        
        // Find the key in target row with closest center X
        let closestCol = 0;
        let closestDistance = Infinity;
        
        targetRowKeys.forEach((keyEl, col) => {
            const rect = keyEl.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const distance = Math.abs(centerX - currentCenterX);
            
            if (distance < closestDistance) {
                closestDistance = distance;
                closestCol = col;
            }
        });
        
        return closestCol;
    }
    
    /**
     * Update the visual selection and show tooltip for selected key
     */
    _updateNavSelection() {
        if (!this.overlay) return;
        
        // Remove previous selection from both key and glyph elements
        this.overlay.querySelectorAll('.nav-selected').forEach(el => {
            el.classList.remove('nav-selected');
        });
        
        if (this.navCol === null) return;
        
        if (this.displayMode === 'keyboard' || this.displayMode === 'tinyapl') {
            // Keyboard mode: use row/col indices
            const rows = this.overlay.querySelectorAll('.array-keyboard-row');
            if (this.navRow === null || this.navRow >= rows.length) return;
            
            const rowKeys = rows[this.navRow].querySelectorAll('.array-keyboard-key');
            if (this.navCol >= rowKeys.length) return;
            
            const keyEl = rowKeys[this.navCol];
            keyEl.classList.add('nav-selected');
            
            // Show tooltip for the selected key's glyph
            this._showNavTooltip(keyEl);
        } else {
            // Category mode: use flat index
            const glyphs = this.overlay.querySelectorAll('.array-keyboard-glyph');
            if (this.navCol >= glyphs.length) return;
            
            const glyphEl = glyphs[this.navCol];
            glyphEl.classList.add('nav-selected');
            
            // Show tooltip for the selected glyph
            const glyph = glyphEl.textContent.trim();
            if (glyph && this.glyphDocs && this.glyphDocs[glyph]) {
                this._showTooltip(glyph, glyphEl);
            } else {
                this._hideTooltip();
            }
        }
    }
    
    /**
     * Get all glyphs on a key element
     * @param {HTMLElement} keyEl - The key element
     * @returns {Array<{glyph: string, element: HTMLElement}>} Array of glyph info
     */
    _getKeyGlyphs(keyEl) {
        const glyphs = [];
        
        const symbolEl = keyEl.querySelector('.array-keyboard-symbol');
        const shiftSymbolEl = keyEl.querySelector('.array-keyboard-shift-symbol');
        const quadrantGlyphs = keyEl.querySelectorAll('.array-keyboard-quadrant-glyph, .array-keyboard-hexquadrant-glyph');
        
        // Main symbol first
        if (symbolEl && symbolEl.textContent.trim()) {
            glyphs.push({ glyph: symbolEl.textContent.trim(), element: symbolEl });
        }
        
        // Then shifted symbol
        if (shiftSymbolEl && shiftSymbolEl.textContent.trim()) {
            glyphs.push({ glyph: shiftSymbolEl.textContent.trim(), element: shiftSymbolEl });
        }
        
        // Then quadrant glyphs
        for (const qg of quadrantGlyphs) {
            if (qg.textContent.trim()) {
                const g = qg.textContent.trim();
                // Don't add duplicates
                if (!glyphs.some(item => item.glyph === g)) {
                    glyphs.push({ glyph: g, element: qg });
                }
            }
        }
        
        return glyphs;
    }
    
    /**
     * Cycle through glyphs on the currently selected key
     * Skips glyphs without documentation
     */
    _cycleNavGlyph() {
        if (!this.overlay || !this.navActive) return;
        
        const rows = this.overlay.querySelectorAll('.array-keyboard-row');
        if (this.navRow === null || this.navRow >= rows.length) return;
        
        const rowKeys = rows[this.navRow].querySelectorAll('.array-keyboard-key');
        if (this.navCol >= rowKeys.length) return;
        
        const keyEl = rowKeys[this.navCol];
        const glyphs = this._getKeyGlyphs(keyEl);
        
        if (glyphs.length <= 1) return; // Nothing to cycle
        
        // Find next glyph with documentation
        const startIndex = this.navGlyphIndex;
        for (let i = 1; i <= glyphs.length; i++) {
            const nextIndex = (startIndex + i) % glyphs.length;
            const g = glyphs[nextIndex]?.glyph;
            if (g && this.glyphDocs && this.glyphDocs[g]) {
                this.navGlyphIndex = nextIndex;
                break;
            }
        }
        
        // Update tooltip
        this._showNavTooltip(keyEl);
    }
    
    /**
     * Show tooltip for the currently navigated key
     * @param {HTMLElement} keyEl - The key element
     */
    _showNavTooltip(keyEl) {
        const glyphs = this._getKeyGlyphs(keyEl);
        
        if (glyphs.length === 0) {
            this._hideTooltip();
            return;
        }
        
        // Clamp navGlyphIndex to valid range
        if (this.navGlyphIndex >= glyphs.length) {
            this.navGlyphIndex = 0;
        }
        
        // If the current glyph has no docs, find the first one that does
        // This auto-cycles to the first documented glyph on the key
        let displayIndex = this.navGlyphIndex;
        if (this.glyphDocs) {
            const currentGlyph = glyphs[displayIndex]?.glyph;
            if (!currentGlyph || !this.glyphDocs[currentGlyph]) {
                // Search for first glyph with docs, starting from current index
                for (let i = 0; i < glyphs.length; i++) {
                    const checkIndex = (displayIndex + i) % glyphs.length;
                    const g = glyphs[checkIndex]?.glyph;
                    if (g && this.glyphDocs[g]) {
                        displayIndex = checkIndex;
                        this.navGlyphIndex = checkIndex; // Update so Shift cycling continues from here
                        break;
                    }
                }
            }
        }
        
        const { glyph, element: targetEl } = glyphs[displayIndex];
        
        if (glyph && targetEl && this.glyphDocs && this.glyphDocs[glyph]) {
            // Show which glyph we're on if there are multiple
            const glyphIndicator = glyphs.length > 1 ? `${displayIndex + 1}/${glyphs.length}` : null;
            this._showTooltip(glyph, targetEl, null, glyphIndicator);
        } else {
            this._hideTooltip();
        }
    }
    
    /**
     * Clear navigation selection
     */
    _clearNavSelection() {
        this.navActive = false;
        this.navRow = null;
        this.navCol = null;
        this.navGlyphIndex = 0;
        
        if (this.overlay) {
            this.overlay.querySelectorAll('.nav-selected').forEach(el => {
                el.classList.remove('nav-selected');
            });
        }
        
        this._hideTooltip();
    }
    
    /**
     * Enable the keyboard
     */
    enable() {
        this.enabled = true;
    }
    
    /**
     * Disable the keyboard (hides it and ignores shortcuts)
     */
    disable() {
        this.enabled = false;
        this.hide();
    }
    
    /**
     * Recreate the overlay (for display mode changes)
     */
    recreateOverlay() {
        const wasVisible = this.isVisible();
        const namesWereVisible = this.namesVisible;
        
        const oldSpacer = this.spacer;
        const oldNamesOverlay = this.namesOverlay;
        const oldTooltip = this.tooltip;
        
        const generation = ++this._recreateGeneration;
        
        const doSwap = () => {
            if (generation !== this._recreateGeneration) return;
            
            this._createOverlay();
            this._createNamesOverlay();
            this._createTooltip();
            
            if (oldSpacer) oldSpacer.remove();
            if (oldNamesOverlay) oldNamesOverlay.remove();
            if (oldTooltip) oldTooltip.remove();
            
            if (wasVisible) {
                this.show();
                if (namesWereVisible) {
                    this.showNames();
                }
            }
        };
        
        if (this.logoPath) {
            // Pre-decode the new logo image before swapping DOM so it renders
            // immediately with no blank frame between old and new logo
            const preload = new Image();
            preload.src = this.logoPath;
            preload.decode().then(doSwap).catch(doSwap);
        } else {
            doSwap();
        }
    }
    
    /**
     * Check if keyboard is visible
     */
    isVisible() {
        return this.wrapper && this.wrapper.classList.contains('show');
    }
    
    /**
     * Show the keyboard
     */
    show() {
        const wasVisible = this.isVisible();
        if (this.wrapper) {
            this.wrapper.classList.add('show');
            this._updateScale();
        }
        // Hide main app container when keyboard is shown
        const mainContainer = document.querySelector('.container');
        if (mainContainer) {
            mainContainer.style.opacity = '0';
            mainContainer.style.pointerEvents = 'none';
        }
        // Hide F1 documentation tooltip when switching to keyboard mode
        document.body.classList.remove('f1-doc-active');
        const f1Tooltip = document.getElementById('f1DocTooltip');
        if (f1Tooltip) {
            f1Tooltip.classList.remove('show');
        }
        if (!wasVisible) this.onVisibilityChange?.(true);
    }
    
    /**
     * Hide the keyboard
     */
    hide() {
        const wasVisible = this.isVisible();
        if (this.wrapper) {
            this.wrapper.classList.remove('show');
        }
        // Also hide names, tooltip, and clear nav when hiding keyboard
        this.hideNames();
        this._clearNavSelection();
        this._hideTooltip(true); // Reset position cache when keyboard is hidden
        
        // Show main app container when keyboard is hidden
        const mainContainer = document.querySelector('.container');
        if (mainContainer) {
            mainContainer.style.opacity = '';
            mainContainer.style.pointerEvents = '';
        }
        if (wasVisible) this.onVisibilityChange?.(false);
    }
    
    /**
     * Toggle keyboard visibility
     */
    toggle() {
        if (this.isVisible()) {
            this.hide();
        } else {
            this.show();
        }
    }
    
    /**
     * Update the keymap and refresh the display
     */
    updateKeymap(keymap, language, prefixKey) {
        this.keymap = keymap;
        if (language) this.language = language;
        if (prefixKey) this.prefixKey = prefixKey;
        
        // Remove old overlay and create new one
        if (this.spacer) {
            const wasVisible = this.isVisible();
            const oldSpacer = this.spacer;
            this._createOverlay();
            oldSpacer.remove();
            if (wasVisible) this.show();
        }
    }
    
    /**
     * Update syntax rules
     */
    updateSyntaxRules(syntaxRules) {
        this.syntaxRules = syntaxRules;
        // Refresh display
        if (this.spacer) {
            const wasVisible = this.isVisible();
            const oldSpacer = this.spacer;
            this._createOverlay();
            oldSpacer.remove();
            if (wasVisible) this.show();
        }
    }
    
    /**
     * Update font family
     */
    updateFont(fontFamily) {
        this.fontFamily = fontFamily;
        if (this.overlay) {
            this.overlay.querySelectorAll('.array-keyboard-symbol, .array-keyboard-shift-symbol').forEach(el => {
                el.style.fontFamily = fontFamily;
            });
        }
    }
    
    /**
     * Remove keyboard from DOM and cleanup
     */
    destroy() {
        if (this.keydownHandler) {
            document.removeEventListener('keydown', this.keydownHandler, true);
        }
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
        }
        if (this.spacer) {
            this.spacer.remove();
        }
        if (this.namesOverlay) {
            this.namesOverlay.remove();
        }
        if (this.searchContainer) {
            this.searchContainer.remove();
        }
        if (this.tooltip) {
            this.tooltip.remove();
        }
        if (this.tooltipTimeout) {
            clearTimeout(this.tooltipTimeout);
        }
        // Note: We don't remove styles as other instances might use them
    }
    
    /**
     * Update glyph names mapping
     * @param {Object} glyphNames - New glyph names mapping
     */
    updateGlyphNames(glyphNames) {
        this.glyphNames = glyphNames;
        
        // Recreate names overlay
        const oldNamesOverlay = this.namesOverlay;
        this._createNamesOverlay();
        if (oldNamesOverlay) oldNamesOverlay.remove();
        
        // Update header hint
        if (this.spacer) {
            const wasVisible = this.isVisible();
            const oldSpacer = this.spacer;
            this._createOverlay();
            oldSpacer.remove();
            if (wasVisible) this.show();
        }
    }
    
    /**
     * Update glyph documentation for hover tooltips
     * @param {Object} glyphDocs - New glyph documentation mapping
     */
    updateGlyphDocs(glyphDocs) {
        this.glyphDocs = glyphDocs;
        
        // Recreate tooltip
        const oldTooltip = this.tooltip;
        this._createTooltip();
        if (oldTooltip) oldTooltip.remove();
        
        // Recreate overlay to re-add hover handlers
        if (this.spacer) {
            const wasVisible = this.isVisible();
            const oldSpacer = this.spacer;
            this._createOverlay();
            oldSpacer.remove();
            if (wasVisible) this.show();
        }
    }
}

// Export for different module systems
export default ArrayKeyboard;

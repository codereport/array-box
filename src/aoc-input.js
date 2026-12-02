// Generate data-only bindings. Numeric encodings prevent pasted text from
// becoming executable source, including quotes, comments, and statement glyphs.
export function inputLines(text) {
    if (!text) return [];
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (lines.at(-1) === '') lines.pop();
    return lines;
}

export const aocNames = language => language === 'uiua'
    ? { input: 'Input', lines: 'Lines', starter: '⧻ Lines' }
    : { input: 'input', lines: 'lines', starter: language === 'bqn' ? '≠lines' : language === 'j' ? '#lines' : '≢lines' };

export function aocPrelude(language, text) {
    const lines = inputLines(text);
    const points = value => Array.from(value, ch => ch.codePointAt(0));
    const aplString = value => `(⎕UCS ${points(value).length ? ',' + points(value).join(' ') : '⍬'})`;
    const bqnString = value => `('a'+⟨${points(value).map(n => String(n - 97).replace('-', '¯')).join(',')}⟩)`;
    switch (language) {
        case 'apl':
            return `input←${aplString(text)}\nlines←${lines.map(line => `(⊂${aplString(line)}),`).join('')}0⍴⊂''\n`;
        case 'bqn':
            return `input ← ${bqnString(text)}\nlines ← ⟨${lines.map(bqnString).join(',')}⟩\n`;
        case 'j': {
            const string = value => `(10 u: ${points(value).length ? ',' + points(value).join(' ') : 'i.0'})`;
            return `input =: ${string(text)}\nlines =: ${lines.length ? lines.map(line => `(<${string(line)})`).join(',') + ',0$a:' : '0$a:'}\n`;
        }
        case 'kap': {
            const string = value => `(unicode:fromCodepoints ${points(value).length ? ',' + points(value).join(' ') : '⍬'})`;
            return `input ← ${string(text)}\nlines ← ${lines.map(line => `(⊂${string(line)}),`).join('')}⍬\n`;
        }
        case 'uiua':
            return `Input ← ${JSON.stringify(text)}\nLines ← {${lines.map(line => JSON.stringify(line)).join(' ')}}\n`;
        case 'tinyapl': {
            const string = value => '"' + value.replaceAll('⍘', '⍘⍘').replaceAll('"', '⍘"') + '"';
            return `input ← ${string(text)}\nlines ← ⟨${lines.map(string).join(' ⋄ ')}⟩\n`;
        }
        default: throw new Error(`Unsupported AoC language: ${language}`);
    }
}

export function prepareAocCode(language, code, input) {
    return input == null ? code : aocPrelude(language, input) + code;
}

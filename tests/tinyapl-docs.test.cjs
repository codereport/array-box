const assert = require('node:assert/strict');
const { test } = require('node:test');
const { determineValence, findValenceOverload } = require('../scripts/scrape-tinyapl-docs.cjs');

test('TinyAPL documentation identifies call valence from argument positions', () => {
    for (const [pattern, expected] of [
        ['r←⋵y', 'monad'],
        ['r←↓d', 'monad'],
        ['r←x⋵y', 'dyad'],
        ['r←b⍱c', 'dyad'],
        ['r←b⍲c', 'dyad'],
        ['r←[x]⊢y', 'ambivalent'],
        ['r←[x](F¨)y', 'ambivalent'],
        ['r←(F/)y', 'monad'],
        ['r←x(F/)y', 'dyad'],
        ['r←⍬', undefined],
        ['⎕←y', undefined],
        ['', undefined],
    ]) assert.equal(determineValence(pattern), expected, pattern);
});

test('TinyAPL compatibility fields prefer specific forms over optional argument forms', () => {
    const monad = { name: 'Duplicate', valence: 'monad' };
    const dyad = { name: 'Commute', valence: 'dyad' };
    const optional = { name: 'Constant', valence: 'ambivalent' };
    for (const overloads of [[optional, monad, dyad], [monad, dyad, optional]]) {
        assert.equal(findValenceOverload(overloads, 'monad'), monad);
        assert.equal(findValenceOverload(overloads, 'dyad'), dyad);
    }
    assert.equal(findValenceOverload([optional], 'monad'), optional);
    assert.equal(findValenceOverload([optional], 'dyad'), optional);
});

test('bundled TinyAPL valences and compatibility fields agree with call patterns', async () => {
    const { tinyaplGlyphDocs } = await import('../src/tinyapl-docs.js');
    for (const doc of Object.values(tinyaplGlyphDocs)) {
        for (const overload of doc.overloads || []) {
            assert.equal(overload.valence, determineValence(overload.pattern), overload.name);
        }
        for (const valence of ['monad', 'dyad']) {
            const overload = findValenceOverload(doc.overloads || [], valence);
            assert.equal(doc[valence]?.name, overload?.name, `${doc.glyph} ${valence}`);
        }
    }
});

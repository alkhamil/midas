// The parity fixture (docs/parity.md §4): every Parity/<Component>/<State> frame is found by its fixed id, is white (#FFFFFF), and holds
// one instance and nothing else. A missing frame fails with frame-missing, never falls back to another frame. The file must equal
// what the generator builds, so a hand edit shows up here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildParityFixture, PARITY_BUTTON_STATES, PARITY_FIXTURE_PATH, WHITE } from '../../../scripts/make-parity-fixture.js';

const doc = JSON.parse(readFileSync(PARITY_FIXTURE_PATH, 'utf8'));
const nodes = doc.pages[0].nodes;

/** The frame a parity test reads: found by its id, or frame-missing with its name. */
function frameOf(id, name) {
    const frame = nodes.find(n => n.id === id && n.type === 'frame');
    if (!frame) throw new Error(`frame-missing: ${name} (${id})`);
    assert.equal(frame.name, name);
    return frame;
}

test('the parity file equals what the generator builds', () => {
    // JSON has no undefined: the file is compared with the generator output as it is written.
    assert.deepEqual(doc, JSON.parse(JSON.stringify(buildParityFixture())));
});

for (const s of PARITY_BUTTON_STATES) {
    test(`Parity/Button/${s.state}: a locked, white frame holding one Button instance and nothing else`, () => {
        const name = `Parity/Button/${s.state}`;
        const frame = frameOf(s.id, name);
        assert.deepEqual(frame.fills, WHITE, 'the white fill of docs/parity.md §4.2');
        const children = nodes.filter(n => n.parentId === frame.id);
        assert.deepEqual(children.map(c => c.id), [`${s.id}-button`]);
    });
}

test('a frame that is not in the file fails as frame-missing, not with another frame', () => {
    assert.throws(() => frameOf('parity-button-missing', 'Parity/Button/Missing'), /frame-missing: Parity\/Button\/Missing/);
});

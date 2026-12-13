// Browser parity from the parity fixture (docs/parity.md §4, §5): each Parity/Button/<State> frame is found by its fixed id (a missing
// frame throws frame-missing, it never falls back to another frame), is white, and holds one Button instance. The instance is measured
// on the canvas and in Play with the strict geometry gate (0.5px, Button) and the pixel gates of the parity helpers. One state per
// measurement; the frames are built by scripts/make-parity-fixture.js and nothing is built here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ROOT, ensureDevServers, launchBrowser, openImportedFile } from './harness.mjs';
import { measurePair } from './parity-helpers.mjs';
import { PARITY_BUTTON_STATES } from '../../../../scripts/make-parity-fixture.js';

const FIXTURE = resolve(ROOT, 'scripts/fixtures/parity-fixture.midas');
const STRICT_PX = 0.5;

test('Parity/Button frames: found by id, white, and the instance matches on the canvas and in Play within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, FIXTURE);

    const failures = [];
    for (const s of PARITY_BUTTON_STATES) {
        const name = `Parity/Button/${s.state}`;
        const frame = await page.evaluate(id => {
            const node = window.midas.doc.get(id);
            return node ? { name: node.name, fills: node.fills } : null;
        }, s.id);
        assert.ok(frame, `frame-missing: ${name} (${s.id})`);
        assert.equal(frame.name, name);
        assert.deepEqual(frame.fills.map(f => f.color), ['#ffffff'], `${name} is not white`);
        const m = await measurePair(page, browser, `${s.id}-button`, name, `pair-parity-button-${s.state.toLowerCase()}`, {
            tolerance: STRICT_PX, rootTolerance: STRICT_PX, outline: true, outlineFromBox: true, maskEdges: true,
        });
        failures.push(...m.failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

// Toast on the canvas and in Play: a created Toast measured at every Size mode and each layer state (the message alone, a description, the close, no type
// icon, an action), the same comparison as the Alert test: every canvas node is a Play element whose box matches within 0.5px. Toast has no border, so no
// outline is measured. Writes .artifacts/toast-parity.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

/** Every state sets all of its props, so the order of the states does not matter. */
const STATES = [
    { name: 'message', props: { showIcon: true, description: false, closable: false, action: false } },
    { name: 'description', props: { showIcon: true, description: true, closable: false, action: false } },
    { name: 'closable', props: { showIcon: true, description: false, closable: true, action: false } },
    { name: 'no-icon', props: { showIcon: false, description: false, closable: false, action: false } },
    { name: 'action', props: { showIcon: true, description: false, closable: false, action: true } },
];

test('a created Toast measures the same on the canvas and in Play at every Size and state, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'toast.midas' }));

    const report = [];
    const failures = [];
    // Built alone, not through Generate Design System: that keeps the page busy and the Play click never returns (AGENTS.md).
    await templateAlone(page, 'button', { name: 'button' });
    const id = await templateAlone(page, 'antd-toast', { name: 'Toast' });
    // In a frame of its own, as the Design tab places it: Play starts at the frame that holds the selection (see template-parity).
    await page.evaluate(id => window.midas.transaction('Frame the component', () => {
        const doc = window.midas.doc; const inst = doc.get(id);
        const w = Math.max(960, Math.round(inst.w) + 600), h = Math.max(360, Math.round(inst.h) + 480);
        const frame = doc.add({ id: `parity-frame-${id}`, type: 'frame', name: 'Parity', parentId: null, x: 0, y: 0, w, h, fills: [], clip: true, component: false, visible: true });
        inst.parentId = frame.id; inst.x = Math.round((w - inst.w) / 2); inst.y = Math.round((h - inst.h) / 2); doc.refresh(); doc.touch(inst);
    }), id);
    await settle(page, 4);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(c => c.id === sizeColl).modes, sizeColl);
    for (const mode of modes) {
        // The Size mode is an Appearance mode, on the Design tab.
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.waitForTimeout(200);
        for (const state of STATES) {
            for (const [name, value] of Object.entries(state.props)) await setProp(page, name, value);
            const label = `antd-toast ${mode.name} ${state.name}`;
            const pair = `pair-antd-toast-${mode.name.toLowerCase()}-${state.name}`;
            // Toast draws no border, so there is no outline to measure.
            const m = await measurePair(page, browser, id, label, pair, { outline: false });
            failures.push(...m.failures);
            if (m.rows) report.push({ label, rows: m.rows, unmapped: m.unmapped, diff: m.diff, edges: m.edges });
        }
    }
    writeFileSync(resolve(ARTIFACTS, 'toast-parity.json'), JSON.stringify(report, null, 2));
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

// Dialog on the canvas and in Play: a created Dialog measured at every Size mode and each prop state, within 0.5px (the same comparison as list-item).
// Dialog has no interaction state, so the states are its props: title, close, description and footer on and off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

// Play clips the bottom of the frame at the dialog, so the frame gets room below it.
async function frameWithRoom(page, id, room) {
    const frameId = await page.evaluate(id => {
        let n = window.midas.doc.get(id);
        while (n.parentId) n = window.midas.doc.get(n.parentId);
        return n.id;
    }, id);
    await page.evaluate(fid => window.midas.select([fid]), frameId);
    const h = await page.evaluate(fid => window.midas.doc.get(fid).h, frameId);
    await page.evaluate(v => window.midas.setProperty('h', v), h + room);
    // The Scroll behavior control is only drawn for a frame, not an instance: the frame's overflow is written directly.
    await page.evaluate(fid => { const n = window.midas.doc.get(fid); n.prototype = { ...n.prototype, overflow: 'vertical' }; window.midas.doc.touch(n); }, frameId);
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
}

// Every state names all of its props: a value set in one state stays for the next.
const STATES = [
    { name: 'full', props: { title: 'Dialog title', closable: true, description: true, footer: true } },
    { name: 'no-close', props: { title: 'Dialog title', closable: false, description: true, footer: true } },
    { name: 'no-description', props: { title: 'Dialog title', closable: true, description: false, footer: true } },
    { name: 'no-title', props: { title: '', closable: true, description: true, footer: true } },
];

// Turning the footer off removes its layer and its Button; turning it on again makes an empty footer (a slot box is not seeded again), so this state runs after all the others.
const NO_FOOTER = { name: 'no-footer', props: { title: 'Dialog title', closable: true, description: true, footer: false } };

test('a created Dialog measures the same on the canvas and in Play at every Size and state, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'antd-dialog.midas' }));

    const id = await templateAlone(page, 'antd-dialog', { name: 'Dialog' });
    await frameWithRoom(page, id, 200);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);

    const failures = [];
    for (const states of [STATES, [NO_FOOTER]]) for (const mode of modes) {
        console.log(`[dialog] ${new Date().toISOString()} size ${mode.name}`);
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
        for (const state of states) {
            for (const [name, value] of Object.entries(state.props)) await setProp(page, name, value);
            const label = `antd-dialog ${mode.name} ${state.name}`;
            const pair = `pair-antd-dialog-${mode.name.toLowerCase()}-${state.name}`;
            // Actual size: a top-level frame is the window in Responsive, which stretched the Dialog to 1400 x 900. The Dialog keeps its own size here.
            const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: true, playMode: 'actual-size' });
            failures.push(...m.failures);
        }
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

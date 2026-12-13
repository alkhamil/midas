// Layout and its parts on the canvas and in Play: a created Header, Content and Footer at every Size, and a created Layout (a header, a Menu as the sider, the
// Content, a footer) with each of its three switches off in turn. The same comparison as nav-menu: every canvas node is a Play element within 0.5px and Play
// draws nothing the canvas does not. Writes one pair per case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

// The canvas shows about 840px between its panels, so the 1200 wide parts are made 600 wide (their width is the node's own).
const WIDTH = 600;

async function open(t, template) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `${template}.midas` }));
    const id = await createFromPanel(page, template);
    await page.evaluate(([id, w]) => { window.midas.select([id]); window.midas.setProperty('w', w); }, [id, WIDTH]);
    await settle(page, 4);
    return { page, browser, id, errors };
}

for (const template of ['antd-header', 'antd-content', 'antd-footer']) {
    test(`a created ${template} measures the same on the canvas and in Play at every Size, within 0.5px`, async t => {
        const { page, browser, id, errors } = await open(t, template);
        const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
        const sizeColl = master.behavior.variables.size;
        const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);
        const failures = [];
        for (const mode of modes) {
            await page.locator('[data-inspector-tab="design"]').click();
            await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
            await page.evaluate(() => document.fonts.ready);
            await settle(page, 6);
            const m = await measurePair(page, browser, id, `${template} ${mode.name}`, `pair-${template}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
            failures.push(...m.failures);
        }
        assert.deepEqual(errors, [], 'console errors while measuring');
        assert.deepEqual(failures, [], 'canvas and Play differ');
    });
}

// The Layout and its Content have no fill of their own (antd's Content is transparent over the page), so the instance gets a white one: the canvas stage behind it is grey and Play's is white.
test('a created Layout measures the same on the canvas and in Play, with each switch off in turn, within 0.5px', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-layout');
    await page.evaluate(() => window.midas.setProperty('fill', '#ffffff'));
    await settle(page, 4);
    const failures = [];
    const cases = [['all', {}], ['no-header', { hasHeader: false }], ['no-sider', { hasHeader: true, hasSider: false }], ['no-footer', { hasSider: true, hasFooter: false }], ['only-content', { hasHeader: false, hasSider: false }]];
    for (const [name, props] of cases) {
        for (const [prop, value] of Object.entries(props)) await setProp(page, prop, value);
        await settle(page, 6);
        const m = await measurePair(page, browser, id, `layout ${name}`, `pair-layout-${name}`, { outline: false, maskEdges: true });
        failures.push(...m.failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

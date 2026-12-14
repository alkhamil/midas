// Select in the studio: its trigger shows the label of the selected option. A pick on the canvas, and a click in Play, both write that label into the trigger;
// the Play trigger reads what the canvas holds. Read from the document and the Play DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('Select: the trigger shows the selected option, on the canvas and after a click in Play', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'select.midas' }));
    const selectId = await createFromPanel(page, 'antd-select');
    await settle(page, 4);

    // A new Select starts with two options in its list; the first is selected, so the trigger reads its label.
    const options = () => page.evaluate(id => {
        const doc = window.midas.doc;
        const box = doc.descendants(id).find(n => n.propBind?.slot === 'options');
        const master = doc.data.pages.flatMap(p => p.nodes).find(n => n.component && n.behavior?.templateId === 'antd-select-option');
        return doc.children(box.id).filter(c => c.sourceId === master.id).map(c => c.id);
    }, selectId);
    const [first, second] = await options();
    // The list starts hidden on the canvas, sits flush under the trigger (no gap), and an option fills the list's width instead of a bound square.
    const shape = await page.evaluate(([id, optionId]) => {
        const doc = window.midas.doc, root = doc.get(id), box = doc.descendants(id).find(n => n.propBind?.slot === 'options'), option = doc.get(optionId);
        return { hidden: box.visible === false, gap: root.vars?.gap ?? null, sizing: option.layoutSizingH, boundWidth: option.vars?.w ?? null };
    }, [selectId, first]);
    assert.deepEqual(shape, { hidden: true, gap: null, sizing: 'fill', boundWidth: null }, 'a hidden list, no gap, a filling option');
    const trigger = () => page.evaluate(id => window.midas.doc.descendants(id).find(n => n.name === 'triggerText').text, selectId);

    // The second option gets its own label; the trigger still shows the first (it is the selected one).
    await page.evaluate(id => window.midas.select([id]), second);
    await setProp(page, 'label', 'Pear');
    assert.equal(await trigger(), 'Option', 'the trigger shows the selected option, not the edited one');

    // On the canvas: selecting the second option writes its label into the trigger.
    await page.evaluate(id => window.midas.select([id]), second);
    await setProp(page, 'active', true);
    await settle(page, 4);
    assert.equal(await trigger(), 'Pear', 'the canvas trigger follows the pick');
    assert.equal(await page.evaluate(id => window.midas.doc.get(id).behavior.props.active, first), false, 'the first option is cleared');

    // Play starts at the top-level frame that holds the selection: give the Select a frame of its own, as the Radio Group test does.
    await page.evaluate(id => window.midas.transaction('Frame the select', () => {
        const doc = window.midas.doc;
        const inst = doc.get(id);
        const frame = doc.add({ id: `select-frame-${id}`, type: 'frame', name: 'Select', parentId: null, x: 0, y: 0, w: 320, h: 200, fills: [], clip: true, component: false });
        inst.parentId = frame.id;
        inst.x = 40; inst.y = 40;
        doc.touch(inst);
    }), selectId);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), selectId);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [role="listbox"]');
    await settle(page, 6);
    const playTrigger = () => page.evaluate(() => document.querySelector('.play-overlay [data-mirror-to]')?.textContent);
    assert.equal(await playTrigger(), 'Pear', 'Play starts with the canvas trigger');

    // A click on the first option selects it; the trigger reads its label in Play.
    // The list is hidden in Play until the trigger opens it.
    await page.locator('.play-overlay [role="listbox"] [data-press="toggle"]').click();
    await page.locator('.play-overlay [role="listbox"] [role="option"]').first().dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await playTrigger(), 'Option', 'a click on the first option writes its label into the trigger');
    assert.equal(await page.evaluate(() => document.querySelectorAll('.play-overlay [role="listbox"] [role="option"][aria-selected="true"]').length), 1, 'one option is selected');
    await page.locator('.play-overlay [role="listbox"]').first().screenshot({ path: `${ARTIFACTS}/select-play.png` });
    assert.deepEqual(errors, [], 'no page errors');
});

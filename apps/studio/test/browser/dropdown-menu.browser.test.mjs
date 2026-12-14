// Dropdown Menu in the studio: a new one holds a Button trigger and three Nav Items on the canvas; in Play the list is hidden until the trigger opens it, a pick
// closes it, and so do an outside click and Escape. Read from the document and the Play DOM.
// The menu stays on the Design System page: moving it into a frame of its own stalls the page (the Select popup note in AGENTS.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

test('Dropdown Menu: the trigger opens the list in Play; a pick, an outside click and Escape close it', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'dropdown-menu.midas' }));
    const id = await createFromPanel(page, 'antd-dropdown-menu');
    await settle(page, 4);

    // The canvas: a Button in the trigger, three Nav Items in the list (drawn always).
    const held = await page.evaluate(id => {
        const doc = window.midas.doc;
        const name = n => doc.data.pages.flatMap(p => p.nodes).find(m => m.id === n.sourceId)?.behavior?.templateId;
        const all = doc.descendants(id);
        return { trigger: all.filter(n => n.isInstance && name(n) === 'button').length, items: all.filter(n => n.isInstance && name(n) === 'antd-nav-item').length };
    }, id);
    assert.deepEqual(held, { trigger: 1, items: 3 });

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(`${root} [data-popup]`, { state: 'attached' });
    await settle(page, 6);
    const shown = () => page.evaluate(async sel => { await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); const box = document.querySelector(sel); const r = box.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(box).display !== 'none'; }, `${root} [data-popup]`);
    assert.equal(await shown(), false, 'the list is hidden until the trigger opens it');

    const trigger = page.locator(`${root} [data-press="toggle"]`).first();
    await trigger.dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), true, 'a click on the trigger opens the list');
    const below = await page.evaluate(sel => { const b = document.querySelector(sel + ' [data-popup]').getBoundingClientRect(), t = document.querySelector(sel + ' [data-press="toggle"]').getBoundingClientRect(); return b.top >= t.bottom - 1 || b.bottom <= t.top + 1; }, root);
    assert.equal(below, true, 'the list sits under the trigger, or above it when there is no room below');
    // The labels stay on one line: the box is as wide as its items.
    const wrapped = await page.evaluate(sel => [...document.querySelectorAll(sel + ' [data-popup] [role="menuitem"] > *')].filter(el => el.getBoundingClientRect().height > 1.6 * parseFloat(getComputedStyle(el).lineHeight)).length, root);
    assert.equal(wrapped, 0, 'no item label wraps');

    await page.locator(`${root} [data-popup] [role="menuitem"]`).nth(1).dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), false, 'a pick closes the list');

    await trigger.dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), true, 'it opens again');
    await page.mouse.click(5, 5);
    await settle(page, 4);
    assert.equal(await shown(), false, 'an outside click closes the list');

    await trigger.dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), true);
    await page.keyboard.press('Escape');
    await settle(page, 4);
    assert.equal(await shown(), false, 'Escape closes the list');
    assert.deepEqual(errors, [], 'no page errors');
});

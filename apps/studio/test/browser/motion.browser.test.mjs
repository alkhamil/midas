// Motion in Play: a popup list eases in as it opens, a Segmented's selected fill travels to the segment clicked, and every cell of a hovered Table row takes the hover fill.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, templateAlone } from './parity-helpers.mjs';

/** Gives the instance a frame of its own and opens Play on it; `ready` is a selector that is in the Play DOM once it is drawn. */
async function playIn(page, id, ready, { w = 480, h = 240 } = {}) {
    await page.evaluate(({ id, w, h }) => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc;
        const inst = doc.get(id);
        const frame = doc.add({ id: `motion-frame-${id}`, type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w, h, fills: [], clip: true, component: false });
        inst.parentId = frame.id;
        inst.x = 40; inst.y = 40;
        doc.touch(inst);
    }), { id, w, h });
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector(ready, { state: 'attached' });
    await settle(page, 6);
}

async function open(t, name) {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    return openImportedFile(browser, isolatedStage({ name }));
}

test('Select: the list eases in as the trigger opens it', async t => {
    const { page, errors } = await open(t, 'motion-select.midas');
    await templateAlone(page, 'antd-select-option', { name: 'Select Option' });
    const id = await templateAlone(page, 'antd-select', { name: 'Select' });
    await settle(page, 4);
    await playIn(page, id, '.play-overlay [role="listbox"] [data-popup]');
    await page.locator('.play-overlay [role="listbox"] [data-press="toggle"]').click();
    const motion = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.play-overlay [data-popup]')); return { properties: cs.transitionProperty, duration: cs.transitionDuration.split(',')[0].trim() }; });
    assert.match(motion.properties, /opacity.*display/, 'the list eases opacity and display');
    assert.notEqual(motion.duration, '0s');
    assert.deepEqual(errors, []);
});

test('Segmented: the selected fill travels to the segment clicked, then rests on it', async t => {
    const { page, errors } = await open(t, 'motion-segmented.midas');
    await templateAlone(page, 'antd-segment', { name: 'Segment' });
    const id = await templateAlone(page, 'antd-segmented', { name: 'Segmented' });
    await settle(page, 4);
    await playIn(page, id, '.play-overlay [data-toggle]');
    const segments = '.play-overlay [data-toggle]';
    const bgs = () => page.evaluate(sel => [...document.querySelectorAll(sel)].map(el => getComputedStyle(el).backgroundColor), segments);
    const before = await bgs();
    // Click the second segment and look at once: the moving fill is a temporary element of the track.
    const travelling = await page.evaluate(sel => {
        const seg = document.querySelectorAll(sel)[1];
        seg.click();
        return [...seg.parentElement.children].some(c => c.style.zIndex === '-1');
    }, segments);
    assert.equal(travelling, true, 'a fill travels while the click settles');
    await page.waitForTimeout(500);
    const after = await bgs();
    assert.notEqual(after[1], before[1], 'the clicked segment takes the selected fill');
    assert.equal(after[0], before[1], 'the first segment gives the fill up');
    assert.equal(await page.evaluate(sel => [...document.querySelectorAll(sel)].some(el => [...el.parentElement.children].some(c => c.style.zIndex === '-1')), segments), false, 'the moving fill is gone');
    assert.deepEqual(errors, []);
});

test('Table row: every cell of a hovered row takes the hover fill', async t => {
    const { page, errors } = await open(t, 'motion-table-row.midas');
    await templateAlone(page, 'antd-table-cell', { name: 'Table Cell' });
    const id = await templateAlone(page, 'antd-table-row', { name: 'Table Row' });
    await settle(page, 4);
    await playIn(page, id, '.play-overlay .antd-table-cell', { w: 480, h: 120 });
    const fills = () => page.evaluate(() => [...document.querySelectorAll('.play-overlay .antd-table-cell')].map(el => getComputedStyle(el).backgroundColor));
    const rest = await fills();
    const first = await page.locator('.play-overlay .antd-table-cell').first().boundingBox();
    await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
    await page.waitForTimeout(400);
    const hovered = await fills();
    assert.ok(hovered.every((c, i) => c !== rest[i]), `every cell of the hovered row changes: ${rest} -> ${hovered}`);
    assert.deepEqual(errors, []);
});

test('Accordion Item: the chevron turns over the Motion duration and the content eases in as the item opens', async t => {
    const { page, errors } = await open(t, 'motion-accordion.midas');
    const id = await templateAlone(page, 'antd-accordion-item', { name: 'Accordion Item' });
    await settle(page, 4);
    await playIn(page, id, '.play-overlay .antd-accordion-item-header');
    const chevron = '.play-overlay [class*="antd-accordion-item-chevron"]';
    const state = () => page.evaluate(chevronSel => {
        const el = [...document.querySelectorAll(chevronSel)].find(e => getComputedStyle(e).display !== 'none');
        const body = document.querySelector('.play-overlay [data-popup]');
        return { turn: getComputedStyle(el).transform, transition: getComputedStyle(el).transitionDuration, bodyTransition: getComputedStyle(body).transitionProperty };
    }, chevron);
    assert.equal((await state()).turn, 'none', 'closed: the chevron is not turned');
    await page.locator('.play-overlay .antd-accordion-item-header').click();
    const opening = await state();
    assert.notEqual(opening.transition, '0s', 'the turn is a transition');
    assert.match(opening.bodyTransition, /opacity.*display/, 'the content eases in and out');
    await page.waitForTimeout(600);
    assert.notEqual((await state()).turn, 'none', 'open: the chevron has turned');
    assert.deepEqual(errors, []);
});

/** A base frame with a button that opens the instance's own frame as a centred overlay, closed by a click outside it. */
async function overlayScene(page, id) {
    return page.evaluate(id => {
        const doc = window.midas.doc;
        const inst = doc.get(id);
        const dest = doc.add({ id: `overlay-dest-${id}`, type: 'frame', name: 'Overlay', parentId: null, x: 600, y: 0, w: 480, h: 360, fills: [], clip: false, component: false });
        inst.parentId = dest.id; inst.x = 40; inst.y = 40; doc.touch(inst);
        const base = window.midas.createAtCenter('frame', { name: 'Base', x: 0, y: 0, w: 480, h: 360 });
        const rect = window.midas.createAtCenter('rect', { name: 'Open', w: 120, h: 40 });
        const button = structuredClone(doc.get(rect.id));
        Object.assign(button, { id: 'open-button', parentId: base.id, x: 20, y: 20, prototype: { version: 2, interactions: [{ id: 'i-open', trigger: { type: 'on-click' }, actions: [{ type: 'open-overlay', destinationId: dest.id, placement: 'center', closeOnOutside: true, transition: { type: 'instant', durationMs: 0 } }] }] } });
        doc.add(button); doc.touch(button);
        window.midas.select([base.id]);
        return { base: base.id, button: button.id };
    }, id);
}

for (const [templateId, label] of [['antd-dialog', 'Dialog'], ['antd-drawer', 'Drawer']]) {
    test(`${label}: its overlay plays the exit as it closes, then leaves`, async t => {
        const { page, errors } = await open(t, `motion-${templateId}.midas`);
        const id = await createFromPanel(page, templateId);
        const ids = await overlayScene(page, id);
        await settle(page, 6);
        await page.locator('#play').click();
        await page.waitForSelector('.play-overlay');
        await page.locator('.play-overlay [aria-label="View options"]').click();
        await page.locator('.play-overlay [data-mode="actual-size"]').click();
        await settle(page, 6);
        await page.locator(`.play-overlay [data-node-id="${ids.button}"]`).click();
        await page.waitForSelector('.play-overlay-frame [data-exit]');
        const entering = await page.evaluate(() => getComputedStyle(document.querySelector('.play-overlay-frame [data-exit]')).animationName);
        assert.match(entering, /enter/, 'the root plays its entrance as the overlay opens');
        await page.waitForTimeout(500);
        const stage = await page.locator('.play-overlay .play-stage').boundingBox();
        await page.mouse.click(stage.x + stage.width - 8, stage.y + stage.height - 8);
        await settle(page, 3);
        const leaving = await page.evaluate(() => { const f = document.querySelector('.play-overlay-frame'); return f ? { leaving: f.dataset.leaving, dismissed: f.querySelector('[data-exit]').hasAttribute('data-dismissed') } : null; });
        assert.deepEqual(leaving, { leaving: 'true', dismissed: true }, 'the overlay is still there, playing its exit');
        await page.waitForTimeout(600);
        assert.equal(await page.locator('.play-overlay-frame').count(), 0, 'then it is gone');
        assert.deepEqual(errors, []);
    });
}

test('Select: the list fades out as it closes and is display none once it has left', async t => {
    const { page, errors } = await open(t, 'motion-select-exit.midas');
    await templateAlone(page, 'antd-select-option', { name: 'Select Option' });
    const id = await templateAlone(page, 'antd-select', { name: 'Select' });
    await settle(page, 4);
    await playIn(page, id, '.play-overlay [role="listbox"] [data-popup]');
    const trigger = page.locator('.play-overlay [role="listbox"] [data-press="toggle"]');
    const list = () => page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.play-overlay [data-popup]')); return { display: cs.display, opacity: Number(cs.opacity) }; });
    await trigger.click();
    await page.waitForTimeout(400);
    assert.deepEqual(await list(), { display: 'flex', opacity: 1 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    const during = await list();
    assert.equal(during.display, 'flex', 'still drawn while it fades');
    assert.ok(during.opacity < 1, 'fading');
    await page.waitForTimeout(400);
    assert.deepEqual(await list(), { display: 'none', opacity: 0 });
    assert.deepEqual(errors, []);
});

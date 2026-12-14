// Select's dropdown in Play: the trigger opens the options box under it, a pick closes it (and writes the label), an outside click and Escape close it, the
// arrows and Enter move and pick through the options, a disabled Select never opens, and a Select near the bottom of the window opens above its trigger.
// The canvas keeps the list drawn (the list is real layers); only Play hides it until the trigger opens it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

/** A Select alone, with its option master first: a new Select seeds its options from the Option master the file has (seedSlot). */
const selectAlone = async page => {
    await templateAlone(page, 'antd-select-option', { name: 'Select Option' });
    return templateAlone(page, 'antd-select', { name: 'Select' });
};

/** The Select's options box in Play and the state Play shows: whether it is drawn, the side it opened to, and the rects of the root and the box. */
const popupState = page => page.evaluate(async () => {
    // The list eases in as it opens (a few px of travel): measure it at rest.
    await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const root = document.querySelector('.play-overlay [role="listbox"]');
    const box = root?.querySelector('[data-popup]');
    if (!root || !box) return null;
    const r = root.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { shown: getComputedStyle(box).display !== 'none', side: box.getAttribute('data-popup-side'), root: { top: r.top, bottom: r.bottom, left: r.left, right: r.right }, box: { top: b.top, bottom: b.bottom, right: b.right }, innerHeight: window.innerHeight, innerWidth: window.innerWidth };
});

const trigger = page => page.locator('.play-overlay [role="listbox"] [data-press="toggle"]');
const triggerText = page => page.evaluate(() => document.querySelector('.play-overlay [data-mirror-to]')?.textContent);
const optionLabel = (page, n) => page.evaluate(n => document.querySelectorAll('.play-overlay [data-popup] > [data-toggle]')[n]?.textContent.trim(), n);
const optionsCount = page => page.evaluate(() => document.querySelectorAll('.play-overlay [data-popup] > [data-toggle]').length);

/** A Select on its own frame of the given size, and the Play that runs it; `at` is the Select's position in the frame. */
async function playSelect(page, id, { frameH = 200, at = { x: 40, y: 40 } } = {}) {
    await page.evaluate(({ id, frameH, at }) => window.midas.transaction('Frame the select', () => {
        const doc = window.midas.doc;
        const inst = doc.get(id);
        const frame = doc.add({ id: `select-frame-${id}`, type: 'frame', name: 'Select', parentId: null, x: 0, y: 0, w: 320, h: frameH, fills: [], clip: true, component: false });
        inst.parentId = frame.id;
        inst.x = at.x; inst.y = at.y;
        doc.touch(inst);
    }), { id, frameH, at });
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [role="listbox"] [data-popup]', { state: 'attached' });
    await settle(page, 6);
}

test('Select in Play: open, pick, outside click, Escape, keyboard, and disabled', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'select-dropdown.midas' }));
    const id = await selectAlone(page);
    await settle(page, 4);
    await playSelect(page, id);

    // Drawn closed: the list is in the DOM and hidden until the trigger opens it.
    assert.equal((await popupState(page)).shown, false, 'the list starts hidden in Play');
    assert.equal(await optionsCount(page), 2, 'the two options are still there');

    // The trigger opens the list under it: its top is the root's bottom edge.
    await trigger(page).click();
    let s = await popupState(page);
    assert.equal(s.shown, true, 'the trigger opens the list');
    assert.equal(s.side, 'below', 'there is room below, so it opens below');
    assert.ok(Math.abs(s.box.top - s.root.bottom) <= 1, `the list sits under the trigger (${s.box.top} vs ${s.root.bottom})`);

    // A pick writes the label into the trigger and closes the list.
    const second = await optionLabel(page, 1);
    await page.locator('.play-overlay [data-popup] > [data-toggle]').nth(1).click();
    await settle(page, 2);
    assert.equal((await popupState(page)).shown, false, 'a pick closes the list');
    assert.equal(await triggerText(page), second, 'the trigger shows the picked label');

    // An outside click closes a shown list; it stays open on a click on the trigger itself.
    await trigger(page).click();
    assert.equal((await popupState(page)).shown, true);
    await page.locator('.play-overlay').click({ position: { x: 2, y: 2 } });
    await settle(page, 2);
    assert.equal((await popupState(page)).shown, false, 'an outside click closes the list');

    // Escape closes a shown list and leaves Play open.
    await trigger(page).click();
    await page.keyboard.press('Escape');
    await settle(page, 2);
    assert.equal((await popupState(page)).shown, false, 'Escape closes the list');
    assert.equal(await page.locator('.play-overlay').count(), 1, 'Play stays open after Escape closed the list');

    // The keys: ArrowDown moves the focus through the options, Enter picks the focused one.
    const first = await optionLabel(page, 0);
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    assert.equal((await popupState(page)).shown, true, 'Enter on the focused trigger opens the list');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await settle(page, 2);
    assert.equal((await popupState(page)).shown, false, 'Enter closes the list after a pick');
    assert.equal(await triggerText(page), first, 'the keys picked the first option');

    // The keyboard round: Enter opens and focuses an option; Home and End jump; Escape returns the focus to the trigger; the trigger shows keyboard focus.
    const focused = () => page.evaluate(() => {
        const a = document.activeElement;
        const list = [...document.querySelectorAll('.play-overlay [data-popup] > [data-toggle]')];
        return { trigger: !!a?.matches('[data-press="toggle"]'), index: list.indexOf(a), focusVisible: !!a?.matches(':focus-visible') };
    });
    await trigger(page).focus();
    assert.equal((await focused()).focusVisible, true, 'the trigger shows keyboard focus (:focus-visible)');
    await page.keyboard.press('Enter');
    await settle(page, 2);
    assert.ok((await focused()).index >= 0, 'opening by keyboard moves the focus into an option');
    await page.keyboard.press('End');
    assert.equal((await focused()).index, 1, 'End takes the last option');
    await page.keyboard.press('Home');
    assert.equal((await focused()).index, 0, 'Home takes the first option');
    await page.keyboard.press('Escape');
    await settle(page, 2);
    assert.equal((await focused()).trigger, true, 'Escape returns the focus to the trigger');

    assert.deepEqual(errors, [], 'console errors');
});

test('a disabled Select never opens its list in Play', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'select-disabled.midas' }));
    const id = await selectAlone(page);
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'disabled', true);
    await settle(page, 4);
    await playSelect(page, id);
    await trigger(page).click();
    await settle(page, 2);
    assert.equal((await popupState(page)).shown, false, 'a disabled trigger does not open the list');
    assert.deepEqual(errors, [], 'console errors');
});

test('a Select near the bottom of the window opens its list above the trigger, inside the window', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'select-flip.midas' }));
    const id = await selectAlone(page);
    await settle(page, 4);
    // A tall frame with the Select at its foot: Play fits the frame to the window, so the Select sits near the window's bottom edge.
    await playSelect(page, id, { frameH: 900, at: { x: 40, y: 820 } });
    await trigger(page).click();
    const s = await popupState(page);
    assert.equal(s.shown, true);
    assert.equal(s.side, 'above', 'no room below, so it opens above');
    assert.ok(Math.abs(s.box.bottom - s.root.top) <= 1, 'the list ends at the trigger\'s top edge');
    assert.ok(s.box.top >= 0 && s.box.bottom <= s.innerHeight, 'the list is inside the window');
    assert.deepEqual(errors, [], 'console errors');
});

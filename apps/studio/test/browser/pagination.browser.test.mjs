// Pagination on the canvas and in Play: the page buttons follow pageCount (added and removed with no leftover layer), the current button follows page
// (1-based labels), the master on the Design System page shows the same buttons as an instance, and an instance set back to the master's defaults matches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';
import { clampPage, pageWindowOf } from '../../../../packages/builder-core/src/behavior-engine/box-window.js';

// The page buttons of a Pagination on the canvas: their labels and whether each is active, and any layer that is not a button or its own label.
const canvasPages = (page, nodeId) => page.evaluate(nodeId => {
    const inst = window.midas.doc.get(nodeId);
    const box = window.midas.doc.descendants(inst.id).find(n => n.propBind?.slot === 'pages');
    const itemMaster = window.midas.doc.data.pages.flatMap(p => p.nodes).find(m => m.component && m.behavior?.templateId === 'antd-pagination-item');
    const kids = window.midas.doc.children(box.id);
    const items = kids.filter(c => c.sourceId === itemMaster.id);
    const labels = items.map(item => window.midas.doc.descendants(item.id).find(n => typeof n.text === 'string')?.text ?? null);
    const active = items.map(item => item.behavior?.props?.active === true);
    const stray = kids.filter(c => c.sourceId !== itemMaster.id).map(c => c.name);
    const layersPerItem = items.map(item => window.midas.doc.descendants(item.id).length);
    return { labels, active, stray, layersPerItem };
}, nodeId);

// The page buttons in Play, of one instance only (Play draws the whole Design System frame around it).
const playPages = (page, nodeId) => page.evaluate(nodeId => [...document.querySelectorAll(`.play-overlay [data-node-id="${nodeId}"] .antd-pagination-item`)].map(el => ({ label: el.textContent.trim(), active: el.hasAttribute('data-active') })), nodeId);

// The expected buttons of a page list: the window of box-window.js (an ellipsis is its label), and the active slot is the clamped page.
const want = (count, page) => {
    const current = clampPage(count, page), slots = pageWindowOf(count, current);
    return { labels: slots.map(v => (v === null ? '…' : String(v))), active: slots.map(v => v === current) };
};

test('Pagination: pageCount and page follow on the canvas and in Play, on the master and an instance alike, with no leftover layers', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination.midas' }));
    const id = await createFromPanel(page, 'antd-pagination');
    await page.evaluate(id => window.midas.select([id]), id);
    const masterId = await page.evaluate(id => window.midas.doc.get(id).sourceId, id);

    const failures = [];
    const checkCanvas = async (nodeId, expected, label) => {
        const got = await canvasPages(page, nodeId);
        if (JSON.stringify(got.labels) !== JSON.stringify(expected.labels)) failures.push(`${label}: canvas labels ${JSON.stringify(got.labels)}, want ${JSON.stringify(expected.labels)}`);
        if (JSON.stringify(got.active) !== JSON.stringify(expected.active)) failures.push(`${label}: canvas active ${JSON.stringify(got.active)}, want ${JSON.stringify(expected.active)}`);
        if (got.stray.length) failures.push(`${label}: stray layers in the page box ${JSON.stringify(got.stray)}`);
        if (got.layersPerItem.some(n => n !== 1)) failures.push(`${label}: a page button has ${JSON.stringify(got.layersPerItem)} layers, want only its label`);
    };
    const checkPlay = async (expected, label) => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
        await settle(page, 2);
        const got = await playPages(page, id);
        if (JSON.stringify(got.map(g => g.label)) !== JSON.stringify(expected.labels)) failures.push(`${label}: Play labels ${JSON.stringify(got.map(g => g.label))}, want ${JSON.stringify(expected.labels)}`);
        if (JSON.stringify(got.map(g => g.active)) !== JSON.stringify(expected.active)) failures.push(`${label}: Play active ${JSON.stringify(got.map(g => g.active))}, want ${JSON.stringify(expected.active)}`);
        await page.locator('[aria-label="Close (Esc)"]').click();
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    };

    // The demo instance and the master start with the same sample values: pageCount 5, page 1.
    await checkCanvas(id, want(5, 1), 'instance start');
    await checkPlay(want(5, 1), 'instance start');
    await checkCanvas(masterId, want(5, 1), 'master start');

    await setProp(page, 'pageCount', 9);
    await checkCanvas(id, want(9, 1), 'instance pageCount 9');
    await checkPlay(want(9, 1), 'instance pageCount 9');
    await setProp(page, 'pageCount', 3);
    await checkCanvas(id, want(3, 1), 'instance pageCount 3');
    await checkPlay(want(3, 1), 'instance pageCount 3');
    await setProp(page, 'page', 2);
    await checkCanvas(id, want(3, 2), 'instance page 2');
    await checkPlay(want(3, 2), 'instance page 2');
    await setProp(page, 'page', 7);
    await checkCanvas(id, want(3, 7), 'instance page 7 past the count');

    // The master's own props are its defaults (the Behavior tab of a master has no instance props to set): an instance that is set back to them shows
    // the same buttons as the master.
    await setProp(page, 'pageCount', 5);
    await setProp(page, 'page', 1);
    await checkCanvas(id, want(5, 1), 'instance back to the master defaults');
    await checkCanvas(masterId, want(5, 1), 'master (defaults)');
    await checkPlay(want(5, 1), 'instance back to the master defaults');

    assert.deepEqual(failures, [], 'canvas, Play and the master must agree at every step');
    assert.deepEqual(errors, [], 'console errors');
});

test('Pagination at 100 pages: the window moves with page on the canvas and in Play, and a click on a number in Play sets the page', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'pagination-100.midas' }));
    const id = await createFromPanel(page, 'antd-pagination');
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'pageCount', 100);

    const failures = [];
    // The window at each page: the labels and the active slot, on the canvas (which the studio keeps) and in Play.
    const at = (labels, active) => ({ labels, active: labels.map((_, i) => i === active) });
    const windows = {
        1: at(['1', '2', '3', '4', '5', '…', '100'], 0),
        50: at(['1', '…', '49', '50', '51', '…', '100'], 3),
        100: at(['1', '…', '96', '97', '98', '99', '100'], 6),
    };
    for (const [pageNo, expected] of Object.entries(windows)) {
        await setProp(page, 'page', Number(pageNo));
        const canvas = await canvasPages(page, id);
        if (JSON.stringify(canvas.labels) !== JSON.stringify(expected.labels)) failures.push(`page ${pageNo}: canvas labels ${JSON.stringify(canvas.labels)}`);
        if (JSON.stringify(canvas.active) !== JSON.stringify(expected.active)) failures.push(`page ${pageNo}: canvas active ${JSON.stringify(canvas.active)}`);
        if (canvas.labels.length !== 7) failures.push(`page ${pageNo}: canvas has ${canvas.labels.length} buttons, want 7`);
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
        await settle(page, 2);
        const play = await playPages(page, id);
        if (JSON.stringify(play.map(p => p.label)) !== JSON.stringify(expected.labels)) failures.push(`page ${pageNo}: Play labels ${JSON.stringify(play.map(p => p.label))}`);
        if (JSON.stringify(play.map(p => p.active)) !== JSON.stringify(expected.active)) failures.push(`page ${pageNo}: Play active ${JSON.stringify(play.map(p => p.active))}`);
        // The ellipses are disabled in Play.
        const disabled = await page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`)].map(el => el.hasAttribute('disabled')), id);
        if (JSON.stringify(disabled) !== JSON.stringify(expected.labels.map(l => l === '…'))) failures.push(`page ${pageNo}: Play disabled ${JSON.stringify(disabled)}`);
        await page.locator('[aria-label="Close (Esc)"]').click();
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    }

    // At page 100 in Play: an ellipsis does nothing; the number 97 sets the page to 97 and the window follows it.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`);
    await settle(page, 2);
    const clickItem = index => page.evaluate(([id, index]) => document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-pagination-item`)[index].click(), [id, index]);
    await clickItem(1);
    if (JSON.stringify((await playPages(page, id)).map(p => p.label)) !== JSON.stringify(windows[100].labels)) failures.push('an ellipsis click changed the window');
    await clickItem(3);
    const after = await playPages(page, id);
    const want97 = at(['1', '…', '96', '97', '98', '99', '100'], 3);
    if (JSON.stringify(after.map(p => p.label)) !== JSON.stringify(want97.labels)) failures.push(`click 97: Play labels ${JSON.stringify(after.map(p => p.label))}`);
    if (JSON.stringify(after.map(p => p.active)) !== JSON.stringify(want97.active)) failures.push(`click 97: Play active ${JSON.stringify(after.map(p => p.active))}`);
    // The look follows the page: the active number has the current fill and the others none; the arrows going forward are muted on the last page and take no click.
    const looks = () => page.evaluate(id => {
        const root = document.querySelector(`.play-overlay [data-node-id="${id}"]`);
        const bg = el => getComputedStyle(el).backgroundColor;
        const items = [...root.querySelectorAll('.antd-pagination-item')];
        const icon = cls => { const el = root.querySelector(`.antd-pagination-${cls}`); return { color: getComputedStyle(el).color, pointer: getComputedStyle(el.closest('[class*="antd-pagination-btn"]')).pointerEvents }; };
        return { filled: items.map(i => bg(i) !== 'rgba(0, 0, 0, 0)'), inked: items.map(i => getComputedStyle(i.querySelector('.antd-pagination-item-label')).color === getComputedStyle(items.find(o => bg(o) !== 'rgba(0, 0, 0, 0)').querySelector('.antd-pagination-item-label')).color), first: icon('first'), prev: icon('prev'), next: icon('next'), last: icon('last') };
    }, id);
    const filledWant = want97.active;
    const l97 = await looks();
    if (JSON.stringify(l97.filled) !== JSON.stringify(filledWant)) failures.push(`click 97: the fill follows ${JSON.stringify(l97.filled)}, want ${JSON.stringify(filledWant)}`);
    if (l97.inked.filter(Boolean).length !== 1 || !l97.inked[3]) failures.push(`click 97: only the active number has the current text colour, got ${JSON.stringify(l97.inked)}`);
    const arrowStep = cls => page.evaluate(([id, cls]) => document.querySelector(`.play-overlay [data-node-id="${id}"] .antd-pagination-btn${cls}`).click(), [id, cls]);
    await arrowStep('Last');
    const atEnd = await looks(), endLabels = (await playPages(page, id)).map(p => p.label);
    if (JSON.stringify(endLabels) !== JSON.stringify(windows[100].labels)) failures.push(`last arrow: ${JSON.stringify(endLabels)}`);
    if (atEnd.next.color !== atEnd.first.color && atEnd.next.color === l97.next.color) failures.push('on the last page the forward arrows are not muted');
    if (atEnd.next.pointer !== 'none' || atEnd.last.pointer !== 'none') failures.push('on the last page the forward arrows take clicks');
    if (atEnd.first.pointer === 'none') failures.push('on the last page the back arrows are blocked');
    await arrowStep('First');
    const atStart = await looks(), startLabels = (await playPages(page, id)).map(p => p.label);
    if (JSON.stringify(startLabels) !== JSON.stringify(windows[1].labels)) failures.push(`first arrow: ${JSON.stringify(startLabels)}`);
    if (atStart.first.pointer !== 'none' || atStart.prev.pointer !== 'none' || atStart.next.pointer === 'none') failures.push('on page 1 only the back arrows are blocked');
    await arrowStep('Next');
    await arrowStep('Next');
    const two = (await playPages(page, id)).map(p => p.active);
    if (JSON.stringify(two) !== JSON.stringify(windows[1].labels.map((_, i) => i === 2))) failures.push(`next twice: ${JSON.stringify(two)}`);
    await page.locator('[aria-label="Close (Esc)"]').click();
    await page.waitForSelector('.play-overlay', { state: 'detached' });

    assert.deepEqual(failures, [], 'canvas and Play must agree at every window, and a Play click must move the page');
    assert.deepEqual(errors, [], 'console errors');
});

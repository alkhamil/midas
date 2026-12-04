// Agent changes in the studio: a batch that an agent queues through the MCP tool apply live in the open tab, as one undo step.
// A batch that fails a check changes nothing (the document and the undo history are as they were) and is reported rejected.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { API_URL, ARTIFACTS, ensureDevServers, launchBrowser, openImportedFile, settle } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

// A value as text: object keys sorted, a key holding undefined left out (the same data as a missing key). An undo restores the same data, not necessarily in the order it was written.
const canon = v => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);

// The first difference between two page lists, as a readable line (page, layer, field), for a failing assertion.
function firstDifference(a, b) {
    for (const [i, page] of a.entries()) {
        const other = b[i];
        if (!other || other.id !== page.id) return `page ${page.name} is missing or moved`;
        if (canon(page) === canon(other)) continue;
        for (const k of new Set([...Object.keys(page), ...Object.keys(other)])) if (k !== 'nodes' && canon(page[k]) !== canon(other[k])) return `${page.name}: page field ${k}: ${canon(other[k]).slice(0, 200)} -> ${canon(page[k]).slice(0, 200)}`;
        const mine = new Map(other.nodes.map(n => [n.id, n]));
        for (const n of page.nodes) {
            const m = mine.get(n.id);
            if (!m) return `${page.name}: layer ${n.name} (${n.id}) is new`;
            for (const k of new Set([...Object.keys(n), ...Object.keys(m)])) if (canon(n[k]) !== canon(m[k])) return `${page.name}: ${n.name} (${n.id}) field ${k}: ${canon(m[k]).slice(0, 160)} -> ${canon(n[k]).slice(0, 160)}`;
        }
        return `${page.name}: ${page.nodes.length} layers before, ${other.nodes.length} now`;
    }
    return 'the page lists differ in length';
}

// The MCP tools as an agent calls them: a write token, Streamable HTTP JSON-RPC.
async function tool(token, name, args) {
    const res = await fetch(`${API_URL}/mcp`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    });
    const { result } = await res.json();
    return { isError: !!result.isError, text: result.content[0].text, content: result.content };
}

test('agent batch: applies live as one undo step, and a rejected batch leaves the file and its history as they were', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-ops.midas' }));
    // Generate the components; the batch works on the page that is open, so the Design System page is open for it.
    const tagId = await createFromPanel(page, 'antd-tag');
    await page.evaluate(() => window.midas.select([]));
    await settle(page, 4);
    const { tagMaster, listMaster, itemMaster, colorVar, types } = await page.evaluate(() => {
        const nodes = window.midas.doc.data.pages.flatMap(p => p.nodes);
        const masterOf = templateId => nodes.find(n => n.component && n.behavior?.templateId === templateId)?.id;
        return { tagMaster: masterOf('antd-tag'), listMaster: masterOf('list'), itemMaster: masterOf('antd-list-item'), colorVar: window.midas.doc.data.variables?.items?.find(i => i.type === 'color')?.id, types: [...new Set((window.midas.doc.data.variables?.items ?? []).map(i => i.type))] };
    });
    assert.ok(tagId && tagMaster && listMaster && itemMaster && colorVar, `masters: tag ${!!tagMaster}, list ${!!listMaster}, item ${!!itemMaster}; colour variable ${colorVar}; variable types ${types.join(', ')}`);
    // The rows of the List the batch put in the stage (an insertInstance id is the Studio's, so the List is found by its master).
    const listRows = () => page.evaluate(([stageId, listId, itemId]) => {
        const doc = window.midas.doc;
        const list = doc.descendants(stageId).find(n => n.isInstance && n.sourceId === listId);
        return doc.descendants(list.id).filter(n => n.isInstance && n.sourceId === itemId).length;
    }, ['agent-stage', listMaster, itemMaster]);

    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => {
        const res = await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent ops browser test', scope: 'write' }) });
        return (await res.json()).token;
    });

    // The document that a rejected batch must leave as it is: the layers of every page, and how many steps the undo history holds.
    const state = () => page.evaluate(() => ({
        pages: window.midas.doc.data.pages.map(p => ({ ...p, nodes: [...p.nodes].sort((x, y) => x.id.localeCompare(y.id)) })),
        undo: window.midas.history.undoStack.length,
    }));
    const operation = async opId => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    const waitFor = async (opId, want) => {
        let op = await operation(opId);
        for (let i = 0; i < 60 && op.status !== want; i++) {
            await new Promise(r => setTimeout(r, 250));
            op = await operation(opId);
        }
        return op;
    };

    const before = await state();

    // 1. One batch, every op: a frame; a Tag in it with its label set to "Shipped"; a List in it with one more row (Plus); the frame's fill bound to a colour variable.
    const queued = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Add a shipped tag',
        ops: [
            { op: 'addLayer', id: 'agent-stage', kind: 'frame', name: 'Agent stage', x: 0, y: 0, w: 360, h: 320 },
            { op: 'insertInstance', id: 'agent-tag', component_id: tagMaster, parent_id: 'agent-stage', x: 40, y: 40 },
            { op: 'setProp', layer_id: 'agent-tag', prop: 'label', value: 'Shipped' },
            { op: 'insertInstance', id: 'agent-list', component_id: listMaster, parent_id: 'agent-stage', x: 0, y: 100 },
            { op: 'fillSlot', layer_id: 'agent-list', slot: 'items' },
            { op: 'bindVariable', layer_id: 'agent-stage', prop: 'fills.0', variable_id: colorVar },
        ],
    });
    assert.equal(queued.isError, false, queued.text);
    const queuedOp = JSON.parse(queued.text);
    assert.ok(queuedOp.open_tabs >= 1, 'the open tab is listening');

    // The canvas updates live: the instance is in the frame and its label text reads "Shipped".
    await page.waitForFunction(() => {
        const doc = window.midas.doc;
        return !!doc.get('agent-stage') && doc.descendants('agent-stage').some(n => n.type === 'text' && n.text === 'Shipped');
    }, null, { timeout: 20000 });
    const applied = await waitFor(queuedOp.operation.id, 'applied');
    assert.equal(applied.status, 'applied', `the batch is reported applied (${applied.reason ?? ''})`);
    assert.equal(typeof applied.version, 'number');
    const after = await state();
    assert.equal(after.undo, before.undo + 1, 'the batch is one undo step');
    assert.equal(await listRows(), 3, 'Plus added a row to the List (two from its seed)');
    assert.equal(await page.evaluate(([id, v]) => window.midas.doc.get(id).vars?.['fills.0'] === v, ['agent-stage', colorVar]), true, 'the frame fill is bound to the variable');
    await settle(page, 6);
    await page.screenshot({ path: `${ARTIFACTS}/agent-ops-applied.png` });

    // The ids the batch made come back by op index: the frame (op 0), the Tag (op 1), the List (op 3), its new row from Plus (op 4).
    const created = applied.created;
    assert.equal(created['0'], 'agent-stage', 'an addLayer gives back its own id');
    assert.ok(await page.evaluate(id => !!window.midas.doc.get(id)?.isInstance, created['1']), 'the Tag is an instance under its real id');
    assert.equal(await page.evaluate(([id, master]) => window.midas.doc.get(id)?.sourceId === master, [created['3'], listMaster]), true, 'the List is the List master\'s instance');
    assert.equal(await page.evaluate(([id, master]) => window.midas.doc.get(id)?.sourceId === master, [created['4'], itemMaster]), true, 'fillSlot gives back the new row');
    assert.equal(applied.saved, true, 'the batch is saved');
    assert.equal(applied.images, 1, 'the batch touched one frame: one picture');

    // insertInstance x and y are the top-left in the parent: the List and the Tag are where the ops put them.
    const at = await page.evaluate(([f, l, t]) => { const d = window.midas.doc; return { list: { x: d.get(l).x, y: d.get(l).y }, tag: { x: d.get(t).x, y: d.get(t).y } }; }, ['agent-stage', created['3'], created['1']]);
    assert.deepEqual(at.list, { x: 0, y: 100 }, 'the List is placed at its x and y');
    assert.deepEqual(at.tag, { x: 40, y: 40 }, 'the Tag is placed at its x and y');
    // The picture: the agent's own PNG, kept in the artifacts so it can be looked at. Not blank: no single colour covers most of it.
    const { content } = await tool(token, 'get_operation', { operation_id: queuedOp.operation.id });
    const image = content.find(c => c.type === 'image');
    assert.ok(image && image.mimeType === 'image/png', 'get_operation returns the picture as image content');
    writeFileSync(`${ARTIFACTS}/agent-batch-picture.png`, Buffer.from(image.data, 'base64'));
    const picture = await page.evaluate(async b64 => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        const px = x.getImageData(0, 0, c.width, c.height).data, counts = new Map();
        for (let i = 0; i < px.length; i += 4) {
            const key = (px[i] << 24 | px[i + 1] << 16 | px[i + 2] << 8 | px[i + 3]) >>> 0;
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        const total = c.width * c.height, top = Math.max(...counts.values());
        return { width: c.width, height: c.height, otherShare: (total - top) / total };
    }, image.data);
    assert.ok(picture.width > 0 && picture.width <= 1200 && picture.height <= 1200, `the picture is at most 1200px (${picture.width}x${picture.height})`);
    assert.ok(picture.otherShare >= 0.1, `the picture is not blank: ${(picture.otherShare * 100).toFixed(1)}% of its pixels differ from the main colour`);

    // 1b. A second batch edits what the first one made, by the id it was given: the Tag's label.
    const second = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Relabel the tag',
        ops: [{ op: 'setProp', layer_id: created['1'], prop: 'label', value: 'Second' }],
    });
    assert.equal(second.isError, false, second.text);
    await page.waitForFunction(id => window.midas.doc.descendants(id).some(n => n.type === 'text' && n.text === 'Second'), 'agent-stage', { timeout: 20000 });
    assert.equal((await waitFor(JSON.parse(second.text).operation.id, 'applied')).status, 'applied', 'the second batch applies');
    await settle(page, 4);

    // 1c. A Size is an Appearance mode: a mode name sets it. A name the Size does not have is refused, and the file stays as it was.
    const sizeOf = id => page.evaluate(id => {
        const inst = window.midas.doc.get(id);
        const cid = window.midas.componentById(inst.sourceId).behavior.variables.size;
        const coll = window.midas.doc.data.variables.collections.find(c => c.id === cid);
        return coll.modes.find(m => m.id === inst.varModes?.[cid])?.name ?? null;
    }, id);
    const sized = await tool(token, 'apply_changes', { file_id: fileId, label: 'Size the tag to lg', ops: [{ op: 'setProp', layer_id: created['1'], prop: 'size', value: 'lg' }] });
    assert.equal((await waitFor(JSON.parse(sized.text).operation.id, 'applied')).status, 'applied', 'the mode name applies');
    assert.equal(await sizeOf(created['1']), 'lg', 'the Tag is now lg');
    const beforeBadSize = await state();
    const badSize = await tool(token, 'apply_changes', { file_id: fileId, label: 'Size the tag to huge', ops: [{ op: 'setProp', layer_id: created['1'], prop: 'size', value: 'huge' }] });
    const refused = await waitFor(JSON.parse(badSize.text).operation.id, 'rejected');
    assert.equal(refused.status, 'rejected');
    assert.match(refused.reason, /huge/, 'the reason names the value');
    assert.equal(await sizeOf(created['1']), 'lg', 'a refused mode leaves the Size as it was');
    assert.equal(canon((await state()).pages), canon(beforeBadSize.pages), 'and changes nothing else');
    await settle(page, 4);

    // 2. Undo takes back the three batches, one step each.
    await page.evaluate(() => window.midas.actions.undo());
    await settle(page, 4);
    await page.evaluate(() => window.midas.actions.undo());
    await settle(page, 4);
    await page.evaluate(() => window.midas.actions.undo());
    await settle(page, 4);
    assert.equal(await page.evaluate(() => !!window.midas.doc.get('agent-stage')), false, 'undo removes the frame and its instance');
    const undone = await state();
    assert.equal(canon(undone.pages), canon(before.pages), `the layers are as before the batch: ${firstDifference(before.pages, undone.pages)}`);

    // 3. A batch that fails a check (its second op names a layer that is not on the page) changes nothing.
    const bad = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'A broken batch',
        ops: [
            { op: 'addLayer', id: 'agent-broken', kind: 'frame', name: 'Broken', x: 0, y: 0, w: 100, h: 100 },
            { op: 'setProp', layer_id: 'no-such-layer', prop: 'label', value: 'Nope' },
        ],
    });
    const badOp = await waitFor(JSON.parse(bad.text).operation.id, 'rejected');
    assert.equal(badOp.status, 'rejected');
    assert.match(badOp.reason, /no-such-layer/);
    const rejected = await state();
    assert.equal(canon(rejected.pages), canon(before.pages), `a rejected batch leaves the layers as they were: ${firstDifference(before.pages, rejected.pages)}`);
    assert.equal(rejected.undo, undone.undo, 'and leaves no step in the undo history');
    assert.deepEqual(errors, [], 'no page errors');
});

test('API access: a token is read only by default; write shows a warning, and the token list says its scope', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'token-scope.midas' }));
    await page.evaluate(() => window.midas.actions.apiAccess());
    await page.waitForSelector('#tk-scope');
    assert.equal(await page.inputValue('#tk-scope'), 'read', 'a new token is read only');
    assert.equal(await page.locator('#tk-warn').isVisible(), false, 'no warning for read');
    await page.selectOption('#tk-scope', 'write');
    assert.equal(await page.locator('#tk-warn').isVisible(), true, 'write shows the warning');
    await page.locator('#modal').screenshot({ path: `${ARTIFACTS}/token-scope-write.png` });
    const name = `Scope check ${Date.now()}`;
    await page.fill('#tk-name', name);
    await page.click('#tk-make');
    await page.waitForSelector('#tk-new');
    const row = await page.locator('.dk-row', { hasText: name }).innerText();
    assert.match(row, /read and write/, 'the list says the token can write');
    await page.locator('#modal').screenshot({ path: `${ARTIFACTS}/token-scope-list.png` });
    // The test token is revoked again: it must not stay in the account.
    await page.evaluate(async name => {
        const { tokens } = await (await fetch('/api/tokens')).json();
        for (const t of tokens.filter(x => x.name === name)) await fetch(`/api/tokens/${t.id}`, { method: 'DELETE' });
    }, name);
    assert.deepEqual(errors, [], 'no page errors');
});

test('agent edits: move, resize and delete a layer the agent made; undo brings it back; a managed layer is refused', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-edits.midas' }));
    await createFromPanel(page, 'antd-tag');
    await page.evaluate(() => window.midas.select([]));
    await settle(page, 4);
    const tagMaster = await page.evaluate(() => window.midas.doc.data.pages.flatMap(p => p.nodes).find(n => n.component && n.behavior?.templateId === 'antd-tag')?.id);
    assert.ok(tagMaster, 'the Tag master is on the Design System page');
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent edits browser test', scope: 'write' }) })).json()).token);
    const operation = async opId => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    const waitFor = async (opId, want) => {
        let op = await operation(opId);
        for (let i = 0; i < 60 && op.status !== want; i++) {
            await new Promise(r => setTimeout(r, 250));
            op = await operation(opId);
        }
        return op;
    };
    const state = () => page.evaluate(() => ({
        pages: window.midas.doc.data.pages.map(p => ({ ...p, nodes: [...p.nodes].sort((x, y) => x.id.localeCompare(y.id)) })),
        undo: window.midas.history.undoStack.length,
    }));
    const rect = id => page.evaluate(id => { const n = window.midas.doc.get(id); return n ? { x: n.x, y: n.y, w: n.w, h: n.h } : null; }, id);

    // A: a frame, a box in it, and a Tag instance in it. The ids come back by op index.
    const a = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Make an edit target',
        ops: [
            { op: 'addLayer', id: 'edit-stage', kind: 'frame', name: 'Edit stage', x: 0, y: 0, w: 360, h: 200 },
            { op: 'addLayer', id: 'edit-box', kind: 'frame', name: 'Box', parent_id: 'edit-stage', x: 20, y: 20, w: 100, h: 50 },
            { op: 'insertInstance', id: 'edit-tag', component_id: tagMaster, parent_id: 'edit-stage', x: 200, y: 20 },
        ],
    });
    assert.equal(a.isError, false, a.text);
    const madeA = await waitFor(JSON.parse(a.text).operation.id, 'applied');
    assert.equal(madeA.status, 'applied', madeA.reason ?? '');
    const tagId = madeA.created['2'];
    assert.ok(tagId, 'the Tag has an id from created');
    await settle(page, 4);
    const beforeB = await state();

    // B: move the box, resize it, and delete the Tag instance: three ops, one undo step.
    const b = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Move, resize and delete',
        ops: [
            { op: 'moveLayer', layer_id: 'edit-box', x: 50, y: 60 },
            { op: 'resizeLayer', layer_id: 'edit-box', w: 120, h: 80 },
            { op: 'deleteLayer', layer_id: tagId },
        ],
    });
    const doneB = await waitFor(JSON.parse(b.text).operation.id, 'applied');
    assert.equal(doneB.status, 'applied', doneB.reason ?? '');
    assert.deepEqual(await rect('edit-box'), { x: 50, y: 60, w: 120, h: 80 }, 'the box is moved and resized');
    assert.equal(await rect(tagId), null, 'the Tag instance is deleted');
    await settle(page, 4);

    // Undo takes back batch B: the box is where it was, and the Tag is back.
    await page.evaluate(() => window.midas.actions.undo());
    await settle(page, 4);
    assert.deepEqual(await rect('edit-box'), { x: 20, y: 20, w: 100, h: 50 }, 'undo puts the box back');
    assert.ok(await rect(tagId), 'undo brings the Tag back');
    assert.equal(canon((await state()).pages), canon(beforeB.pages), 'the file is as it was before batch B');

    // C: the label inside the Tag is managed by it: an agent cannot resize it on its own. The batch is refused and nothing changes.
    const label = await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.behavior?.slot === 'label')?.id, tagId);
    assert.ok(label, 'the Tag has its managed label');
    const beforeC = await state();
    const c = await tool(token, 'apply_changes', { file_id: fileId, label: 'Resize the label', ops: [{ op: 'resizeLayer', layer_id: label, w: 10, h: 10 }] });
    const refused = await waitFor(JSON.parse(c.text).operation.id, 'rejected');
    assert.equal(refused.status, 'rejected');
    assert.match(refused.reason, /managed by its instance/);
    assert.equal(canon((await state()).pages), canon(beforeC.pages), 'a refused resize changes nothing');
    assert.deepEqual(errors, [], 'no page errors');
});

test('agent edits: a bound size and a box row are refused; a resized text keeps its width after layout and a reload', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-gaps.midas' }));
    await createFromPanel(page, 'antd-tag');
    await page.evaluate(() => window.midas.select([]));
    await settle(page, 4);
    const masters = await page.evaluate(() => {
        const nodes = window.midas.doc.data.pages.flatMap(p => p.nodes);
        const masterOf = templateId => nodes.find(n => n.component && n.behavior?.templateId === templateId)?.id;
        return { tag: masterOf('antd-tag'), list: masterOf('list') };
    });
    assert.ok(masters.tag && masters.list, 'the Tag and List masters are on the Design System page');
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent gaps browser test', scope: 'write' }) })).json()).token);
    const operation = async opId => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    const waitFor = async (opId, want) => {
        let op = await operation(opId);
        for (let i = 0; i < 60 && op.status !== want; i++) {
            await new Promise(r => setTimeout(r, 250));
            op = await operation(opId);
        }
        return op;
    };
    const state = () => page.evaluate(() => ({
        pages: window.midas.doc.data.pages.map(p => ({ ...p, nodes: [...p.nodes].sort((x, y) => x.id.localeCompare(y.id)) })),
        undo: window.midas.history.undoStack.length,
    }));
    const node = id => page.evaluate(id => { const n = window.midas.doc.get(id); return n ? { x: n.x, y: n.y, w: n.w, h: n.h, autoW: n.autoW ?? null, vars: n.vars ?? {} } : null; }, id);

    // A: a frame with a Tag, a List (with a Plus row) and a text layer. The ids come back by op index.
    const a = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Make the gap targets',
        ops: [
            { op: 'addLayer', id: 'gap-stage', kind: 'frame', name: 'Gap stage', x: 0, y: 0, w: 360, h: 320 },
            { op: 'insertInstance', id: 'gap-tag', component_id: masters.tag, parent_id: 'gap-stage', x: 20, y: 20 },
            { op: 'insertInstance', id: 'gap-list', component_id: masters.list, parent_id: 'gap-stage', x: 0, y: 80 },
            { op: 'fillSlot', layer_id: 'gap-list', slot: 'items' },
            { op: 'addLayer', id: 'gap-text', kind: 'text', name: 'Caption', parent_id: 'gap-stage', x: 20, y: 280, w: 200, h: 30, text: 'Hello' },
        ],
    });
    assert.equal(a.isError, false, a.text);
    const madeA = await waitFor(JSON.parse(a.text).operation.id, 'applied');
    assert.equal(madeA.status, 'applied', madeA.reason ?? '');
    // created: op 0 frame, 1 Tag, 2 List, 3 its Plus row; the text keeps its own id (op 4).
    const tagId = madeA.created['1'], listId = madeA.created['2'], rowOf = madeA.created['3'], textOf = 'gap-text';
    assert.ok(tagId && listId && rowOf, 'the batch gave back the Tag, the List and its row');
    await settle(page, 4);
    const tag = await node(tagId);
    assert.ok(tag.vars.h !== undefined, 'the Tag height is bound to a variable (the case the refusal is for)');

    // 1. Bound size: resizing the Tag's bound height is refused, and the file stays as it was.
    const beforeBound = await state();
    const bound = await tool(token, 'apply_changes', { file_id: fileId, label: 'Resize the tag', ops: [{ op: 'resizeLayer', layer_id: tagId, w: tag.w, h: tag.h + 10 }] });
    const refusedBound = await waitFor(JSON.parse(bound.text).operation.id, 'rejected');
    assert.equal(refusedBound.status, 'rejected');
    assert.match(refusedBound.reason, /bound to a variable/);
    assert.deepEqual(await node(tagId), tag, 'the Tag size is as it was');
    assert.equal(canon((await state()).pages), canon(beforeBound.pages), 'a refused bound resize changes nothing');

    // 2. Box row: deleting a row of the List's box is refused, and the row stays.
    const row = await node(rowOf);
    assert.ok(row, 'the row exists');
    const beforeRow = await state();
    const rowDel = await tool(token, 'apply_changes', { file_id: fileId, label: 'Delete a list row', ops: [{ op: 'deleteLayer', layer_id: rowOf }] });
    const refusedRow = await waitFor(JSON.parse(rowDel.text).operation.id, 'rejected');
    assert.equal(refusedRow.status, 'rejected');
    assert.match(refusedRow.reason, /box slot/);
    assert.ok(await node(rowOf), 'the row is still there');
    assert.equal(canon((await state()).pages), canon(beforeRow.pages), 'a refused row delete changes nothing');

    // 3. Text: resizing an auto-width text fixes its width; a layout pass and a reload keep it.
    const textBefore = await node(textOf);
    assert.equal(textBefore.autoW, true, 'an agent-made text is auto-width, as a text the Text tool makes');
    const resized = await tool(token, 'apply_changes', { file_id: fileId, label: 'Resize the caption', ops: [{ op: 'resizeLayer', layer_id: textOf, w: 150, h: 30 }] });
    const doneResize = await waitFor(JSON.parse(resized.text).operation.id, 'applied');
    assert.equal(doneResize.status, 'applied', doneResize.reason ?? '');
    assert.equal(doneResize.saved, true, 'the resize is saved');
    await settle(page, 4);
    assert.deepEqual(pick(await node(textOf)), { w: 150, h: 30, autoW: false }, 'the width is fixed after the resize');
    // A layout pass: move the frame's contents by another batch, so the text is laid out again.
    const moved = await tool(token, 'apply_changes', { file_id: fileId, label: 'Move the caption', ops: [{ op: 'moveLayer', layer_id: textOf, x: 24, y: 280 }] });
    assert.equal((await waitFor(JSON.parse(moved.text).operation.id, 'applied')).status, 'applied');
    await settle(page, 6);
    assert.deepEqual(pick(await node(textOf)), { w: 150, h: 30, autoW: false }, 'the width is still fixed after a layout pass');
    // A reload: the saved file opens with the same width.
    await page.reload();
    await page.waitForFunction(id => window.midas?.ready && !!window.midas.doc.get(id), textOf, { timeout: 60000 });
    await settle(page, 6);
    assert.deepEqual(pick(await node(textOf)), { w: 150, h: 30, autoW: false }, 'after a reload the width is still fixed');
    assert.deepEqual(errors, [], 'no page errors');
});

// The fields of a node the gap test compares.
const pick = n => ({ w: n.w, h: n.h, autoW: n.autoW });

test('agent save retry: a batch applied while its save failed is marked saved by the next save', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-retry.midas' }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent retry browser test', scope: 'write' }) })).json()).token);
    // The first save of the file (its metadata) fails once; the tab retries it on its own.
    let failed = 0;
    await page.route(url => new URL(url).pathname === `/api/files/${fileId}`, route => {
        if (route.request().method() === 'PUT' && failed === 0) {
            failed++;
            return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal","message":"down"}' });
        }
        return route.continue();
    });
    const queued = await tool(token, 'apply_changes', { file_id: fileId, label: 'Add a frame while the save fails', ops: [{ op: 'addLayer', id: 'retry-frame', kind: 'frame', name: 'Retry frame', x: 0, y: 0, w: 100, h: 100 }] });
    const opId = JSON.parse(queued.text).operation.id;
    const status = async () => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    let op = await status();
    for (let i = 0; i < 60 && op.status !== 'applied'; i++) {
        await new Promise(r => setTimeout(r, 250));
        op = await status();
    }
    assert.equal(op.status, 'applied', op.reason ?? '');
    assert.equal(op.saved, false, 'the batch is applied, but its save failed');
    assert.equal(failed, 1, 'the first save failed once');
    // The retry (5 seconds later) saves the file; the batch is then marked saved at the version it was saved as.
    for (let i = 0; i < 80 && op.saved !== true; i++) {
        await new Promise(r => setTimeout(r, 500));
        op = await status();
    }
    assert.equal(op.saved, true, 'the next save marks the batch saved');
    const serverVersion = await page.evaluate(async id => (await (await fetch(`/api/files/${id}`)).json()).file.version, fileId);
    assert.equal(op.version, serverVersion, 'the saved version is the version the server has');
    assert.deepEqual(errors.filter(e => !/500/.test(e)), [], 'no page errors beyond the one failed save');
});

test('agent save race: a save that lands before the saved call is answered with the file version and retried once', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-race.midas' }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent race browser test', scope: 'write' }) })).json()).token);
    // The first save of the file fails once, so the batch is applied unsaved.
    let failed = 0;
    await page.route(url => new URL(url).pathname === `/api/files/${fileId}`, route => {
        if (route.request().method() === 'PUT' && failed === 0) {
            failed++;
            return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal","message":"down"}' });
        }
        return route.continue();
    });
    // The first saved call finds the file one version further on, as if another save landed at the same moment.
    let savedCalls = 0;
    await page.route(url => /^\/api\/file-ops\/[^/]+\/saved$/.test(new URL(url).pathname), async route => {
        savedCalls++;
        if (savedCalls === 1)
            await page.evaluate(async id => {
                const { file } = await (await fetch(`/api/files/${id}`)).json();
                await fetch(`/api/files/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: file.name, meta: file.meta, baseVersion: file.version }) });
            }, fileId);
        return route.continue();
    });
    const queued = await tool(token, 'apply_changes', { file_id: fileId, label: 'Add a frame during a race', ops: [{ op: 'addLayer', id: 'race-frame', kind: 'frame', name: 'Race frame', x: 0, y: 0, w: 100, h: 100 }] });
    const opId = JSON.parse(queued.text).operation.id;
    const status = async () => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    let op = await status();
    for (let i = 0; i < 60 && op.status !== 'applied'; i++) {
        await new Promise(r => setTimeout(r, 250));
        op = await status();
    }
    assert.equal(op.status, 'applied', op.reason ?? '');
    assert.equal(op.saved, false, 'the batch is applied, but its save failed');
    for (let i = 0; i < 80 && op.saved !== true; i++) {
        await new Promise(r => setTimeout(r, 500));
        op = await status();
    }
    assert.equal(op.saved, true, 'the batch is marked saved after the race');
    assert.equal(savedCalls, 2, 'the saved call was retried once, after the 409');
    const serverVersion = await page.evaluate(async id => (await (await fetch(`/api/files/${id}`)).json()).file.version, fileId);
    assert.equal(op.version, serverVersion, 'the batch is marked at the version the server has');
    assert.deepEqual(errors.filter(e => !/500|409/.test(e)), [], 'no page errors beyond the expected failed save and the 409');
});

test('agent pictures: a batch that touches four frames gets a picture of the first three', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-pictures.midas' }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent pictures browser test', scope: 'write' }) })).json()).token);
    const frame = (i) => ({ op: 'addLayer', id: `pic-frame-${i}`, kind: 'frame', name: `Picture frame ${i}`, x: i * 260, y: 0, w: 200, h: 150 });
    const label = i => ({ op: 'addLayer', id: `pic-text-${i}`, kind: 'text', name: `Picture text ${i}`, parent_id: `pic-frame-${i}`, x: 20, y: 60, w: 160, h: 30, text: `Frame ${i}` });
    const queued = await tool(token, 'apply_changes', { file_id: fileId, label: 'Four frames', ops: [0, 1, 2, 3].flatMap(i => [frame(i), label(i)]) });
    const opId = JSON.parse(queued.text).operation.id;
    const status = async () => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    let op = await status();
    for (let i = 0; i < 60 && op.status !== 'applied'; i++) {
        await new Promise(r => setTimeout(r, 250));
        op = await status();
    }
    assert.equal(op.status, 'applied', op.reason ?? '');
    assert.equal(op.images, 3, 'four frames, three pictures');
    const { content } = await tool(token, 'get_operation', { operation_id: opId });
    const images = content.filter(c => c.type === 'image');
    assert.equal(images.length, 3);
    for (const image of images) {
        const share = await page.evaluate(async b64 => {
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const x = c.getContext('2d');
            x.drawImage(img, 0, 0);
            const px = x.getImageData(0, 0, c.width, c.height).data, counts = new Map();
            for (let i = 0; i < px.length; i += 4) {
                const key = (px[i] << 24 | px[i + 1] << 16 | px[i + 2] << 8 | px[i + 3]) >>> 0;
                counts.set(key, (counts.get(key) ?? 0) + 1);
            }
            return { width: c.width, height: c.height, otherShare: (c.width * c.height - Math.max(...counts.values())) / (c.width * c.height) };
        }, image.data);
        assert.ok(share.width <= 1200 && share.height <= 1200, `a picture is at most 1200px (${share.width}x${share.height})`);
        assert.ok(share.otherShare > 0, 'a picture is not a single colour: its text is drawn');
    }
    assert.deepEqual(errors, [], 'no page errors');
});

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
    assert.equal(applied.image, true, 'the operation has a picture');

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

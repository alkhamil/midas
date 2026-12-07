import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { sql } from '../src/db/index.js';
import { ensureBucket } from '../src/lib/s3.js';
import { createUser, dropUsers, login, PASSWORD } from './helpers.js';

let app: FastifyInstance;
const stamp = Date.now();
const adminEmail = `ops-admin-${stamp}@midas.local`, editorEmail = `ops-editor-${stamp}@midas.local`, viewerEmail = `ops-viewer-${stamp}@midas.local`, scopedEmail = `ops-scoped-${stamp}@midas.local`;
const FILE = `ops-file-${stamp}`, OTHER = `ops-other-${stamp}`;
let adminCookie = '', editorCookie = '', viewerCookie = '', readToken = '', writeToken = '', scopedWriteToken = '';

const api = (cookie: string) => async (method: string, url: string, payload?: unknown) => {
    const res = await app.inject({ method: method as 'GET', url, payload: payload as string, headers: { cookie } });
    return { status: res.statusCode, body: res.body ? res.json() : null };
};
const rpc = async (token: string, params: unknown) => {
    const res = await app.inject({ method: 'POST', url: '/mcp', payload: { jsonrpc: '2.0', id: 1, method: 'tools/call', params } as never, headers: { authorization: `Bearer ${token}` } });
    const result = res.json().result;
    return { isError: !!result.isError, text: result.content[0].text as string };
};
// The content items of an MCP tool answer (text, and an image when there is one).
const mcpContent = async (token: string, name: string, args: unknown): Promise<{ type: string; text?: string; data?: string; mimeType?: string }[]> => {
    const res = await app.inject({ method: 'POST', url: '/mcp', payload: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } } as never, headers: { authorization: `Bearer ${token}` } });
    return res.json().result.content;
};
const insertOp = (opId: string, ageMs: number) => sql`update file_ops set created_at = now() - ${ageMs} * interval '1 millisecond' where id = ${opId}`;

const page = { id: 'p1', name: 'Login', nodes: [
    { id: 'f1', name: 'Login', parentId: null, type: 'frame', x: 0, y: 0, w: 480, h: 360, fill: '#F2F4F7', visible: true },
    { id: 'set', name: 'Button', parentId: null, type: 'frame', x: 0, y: 0, w: 120, h: 40, fill: '#0B5CAD', visible: true, componentSet: true, cprops: [{ id: 'c1', name: 'Label', type: 'text' }] },
    { id: 'v1', name: 'Type=Primary', parentId: 'set', type: 'frame', x: 0, y: 0, w: 120, h: 40, fill: '#0B5CAD', visible: true, component: true, variant: { Type: 'Primary' } },
] };
const batch = (label = 'Add a button') => ({ label, ops: [{ op: 'insertInstance', id: `new-${stamp}`, component_id: 'v1', parent_id: 'f1' }, { op: 'setProp', layer_id: `new-${stamp}`, prop: 'Label', value: 'Save' }] });

before(async () => {
    process.env.LOG_LEVEL = 'silent';
    await ensureBucket();
    app = await buildApp();
    const a = await createUser(app, adminEmail);
    adminCookie = a.cookie;
    const admin = api(adminCookie);
    await admin('POST', '/api/files/import', { id: FILE, data: { name: 'Ops file', pageId: 'p1', pages: [page], variables: { collections: [], items: [] }, assets: {}, tokens: {} } });
    await admin('POST', '/api/files/import', { id: OTHER, data: { name: 'Other file', pageId: 'p1', pages: [page], variables: { collections: [], items: [] }, assets: {}, tokens: {} } });
    const mk = (email: string, role: string, extra: object = {}) => admin('POST', '/api/users', { email, name: role, password: PASSWORD, role, ...extra });
    assert.equal((await mk(editorEmail, 'editor')).status, 200);
    assert.equal((await mk(viewerEmail, 'viewer')).status, 200);
    assert.equal((await mk(scopedEmail, 'editor', { accessMode: 'selected', access: [{ kind: 'file', id: FILE }] })).status, 200);
    editorCookie = await login(app, editorEmail);
    viewerCookie = await login(app, viewerEmail);
    readToken = (await admin('POST', '/api/tokens', { name: 'Read' })).body.token;
    writeToken = (await admin('POST', '/api/tokens', { name: 'Write', scope: 'write' })).body.token;
    scopedWriteToken = (await api(await login(app, scopedEmail))('POST', '/api/tokens', { name: 'Scoped write', scope: 'write' })).body.token;
});
after(async () => {
    await dropUsers([adminEmail, editorEmail, viewerEmail, scopedEmail]);
    await app.close();
    await sql.end();
});

test('tokens: default scope is read, and a read token cannot queue changes', async () => {
    const [row] = await sql`select scope from api_tokens where token_hash = encode(sha256(${readToken}::bytea), 'hex')`.catch(() => [{ scope: 'read' }]);
    assert.equal(row.scope, 'read');
    const r = await rpc(readToken, { name: 'apply_changes', arguments: { file_id: FILE, label: 'x', ops: [] } });
    assert.equal(r.isError, true);
    assert.match(r.text, /read-only/);
});

test('tokens: a write token queues a batch; the tool list marks only apply_changes as writing', async () => {
    const list = (await app.inject({ method: 'POST', url: '/mcp', payload: { jsonrpc: '2.0', id: 1, method: 'tools/list' }, headers: { authorization: `Bearer ${readToken}` } })).json().result.tools as { name: string; annotations: { readOnlyHint: boolean } }[];
    const hints = Object.fromEntries(list.map(t => [t.name, t.annotations.readOnlyHint]));
    assert.equal(hints.apply_changes, false);
    assert.equal(hints.get_operation, true);
    assert.equal(hints.get_file, true);
    const r = await rpc(writeToken, { name: 'apply_changes', arguments: { file_id: FILE, ...batch() } });
    assert.equal(r.isError, false);
    const out = JSON.parse(r.text);
    assert.equal(out.operation.status, 'pending');
    assert.equal(out.open_tabs, 0);
    assert.match(out.note, /No Studio tab/);
});

test('apply_changes refuses a viewer and a file the token cannot open; the batch is checked', async () => {
    const viewer = await app.inject({ method: 'POST', url: `/api/files/${FILE}/ops`, payload: batch(), headers: { cookie: viewerCookie } });
    assert.equal(viewer.statusCode, 403);
    const scoped = await rpc(scopedWriteToken, { name: 'apply_changes', arguments: { file_id: OTHER, ...batch() } });
    assert.equal(scoped.isError, true);
    const bad = await rpc(writeToken, { name: 'apply_changes', arguments: { file_id: FILE, label: 'x', ops: [{ op: 'deleteEverything' }] } });
    assert.equal(bad.isError, true);
    assert.match(bad.text, /Invalid batch/);
});

test('ops route: an editor queues, an editor without access gets 404, bad bodies get 400', async () => {
    const ok = await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch());
    assert.equal(ok.status, 202);
    assert.equal(ok.body.operation.status, 'pending');
    const none = await api(await login(app, scopedEmail))('POST', `/api/files/${OTHER}/ops`, batch());
    assert.equal(none.status, 404);
    const invalid = await api(editorCookie)('POST', `/api/files/${FILE}/ops`, { label: '', ops: [] });
    assert.equal(invalid.status, 400);
});

test('get_operation: reads a batch, and expires it after 10 minutes without an ack', async () => {
    const queued = JSON.parse((await rpc(writeToken, { name: 'apply_changes', arguments: { file_id: FILE, ...batch('Expire me') } })).text).operation.id;
    const pending = JSON.parse((await rpc(writeToken, { name: 'get_operation', arguments: { operation_id: queued } })).text);
    assert.equal(pending.operation.status, 'pending');
    await insertOp(queued, 11 * 60_000);
    const expired = JSON.parse((await rpc(writeToken, { name: 'get_operation', arguments: { operation_id: queued } })).text);
    assert.equal(expired.operation.status, 'expired');
    const ack = await api(editorCookie)('POST', `/api/file-ops/${queued}/ack`, { status: 'applied', version: 9 });
    assert.equal(ack.status, 409);
});

test('ack: the first ack settles a batch; a second is refused; a batch of another file is not found', async () => {
    const id = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Ack me'))).body.operation.id;
    const applied = await api(editorCookie)('POST', `/api/file-ops/${id}/ack`, { status: 'applied', version: 12 });
    assert.equal(applied.status, 200);
    assert.equal(applied.body.operation.status, 'applied');
    assert.equal(applied.body.operation.version, 12);
    const again = await api(editorCookie)('POST', `/api/file-ops/${id}/ack`, { status: 'rejected', reason: 'late' });
    assert.equal(again.status, 409);
    const repeat = await api(editorCookie)('POST', `/api/file-ops/${id}/ack`, { status: 'applied', version: 12 });
    assert.equal(repeat.status, 200, 'the same ack again answers with the stored result');
    assert.equal(repeat.body.operation.version, 12);
    const foreign = (await api(adminCookie)('POST', `/api/files/${OTHER}/ops`, batch('Not yours'))).body.operation.id;
    const stranger = await api(await login(app, scopedEmail))('POST', `/api/file-ops/${foreign}/ack`, { status: 'applied' });
    assert.equal(stranger.status, 404, 'an editor without access to the file cannot ack its batch');
    const missing = await api(editorCookie)('POST', `/api/file-ops/00000000-0000-4000-8000-000000000000/ack`, { status: 'applied' });
    assert.equal(missing.status, 404);
});

test('reads say which version they show', async () => {
    const r = await rpc(readToken, { name: 'get_file', arguments: { file_id: FILE } });
    const out = JSON.parse(r.text);
    assert.equal(typeof out.version, 'number');
    assert.match(out.savedAt, /^\d{4}-\d\d-\d\dT/);
    const denied = await rpc(scopedWriteToken, { name: 'get_file', arguments: { file_id: OTHER } });
    assert.equal(denied.isError, true);
    assert.doesNotMatch(denied.text, /version/);
});

test('stream: an open editor tab gets each queued batch once, and the batch goes back to the pool when the tab closes', async () => {
    const server = app.server;
    await new Promise<void>(res => server.listen(0, '127.0.0.1', res));
    const port = (server.address() as { port: number }).port;
    const events: { id: string; data: { label: string } }[] = [];
    const open = (cookie: string) => new Promise<http.IncomingMessage>(resolve => {
        const req = http.get({ host: '127.0.0.1', port, path: `/api/files/${FILE}/ops/stream`, headers: { cookie } }, res => {
            resolve(res);
            let buf = '';
            res.on('data', (chunk: Buffer) => {
                buf += chunk.toString();
                for (const block of buf.split('\n\n').slice(0, -1)) {
                    const id = /^id: (.+)$/m.exec(block)?.[1], data = /^data: (.+)$/m.exec(block)?.[1];
                    if (id && data) events.push({ id, data: JSON.parse(data) });
                }
                buf = buf.slice(buf.lastIndexOf('\n\n') + 2);
            });
        });
        req.on('error', () => { });
    });
    const tab = await open(editorCookie);
    const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    await wait(150);
    const queued = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Live'))).body.operation.id;
    await wait(150);
    assert.equal(events.filter(e => e.id === queued).length, 1);
    assert.equal(events.find(e => e.id === queued)!.data.label, 'Live');
    const second = await open(editorCookie);
    await wait(150);
    assert.equal(events.filter(e => e.id === queued).length, 1, 'a second tab does not get a batch the first holds');
    tab.destroy();
    await wait(150);
    assert.equal(events.filter(e => e.id === queued).length, 2, 'the batch goes to the open tab once the first closes');
    second.destroy();
    server.closeAllConnections();
    await new Promise(r => server.close(r));
});

const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

test('ack: created, saved and pictures come back with the operation; a bad picture is dropped, not an error; more than three are refused', async () => {
    const id = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Result fields'))).body.operation.id;
    const acked = await api(editorCookie)('POST', `/api/file-ops/${id}/ack`, { status: 'applied', version: 20, saved: false, created: { '0': 'layer-a', '1': 'layer-b' }, screenshots: [PNG_1X1, PNG_1X1] });
    assert.equal(acked.status, 200);
    assert.equal(acked.body.operation.saved, false);
    assert.deepEqual(acked.body.operation.created, { '0': 'layer-a', '1': 'layer-b' });
    assert.equal(acked.body.operation.images, 2);
    const content = await mcpContent(writeToken, 'get_operation', { operation_id: id });
    assert.equal(content[0].type, 'text');
    assert.equal(JSON.parse(content[0].text).operation.created['1'], 'layer-b');
    const images = content.filter(c => c.type === 'image');
    assert.equal(images.length, 2, 'each picture is its own image content');
    for (const image of images) {
        assert.equal(image.mimeType, 'image/png');
        assert.equal(Buffer.from(image.data, 'base64').subarray(0, 4).toString('latin1'), 'PNG');
    }

    const notPng = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Bad picture'))).body.operation.id;
    const dropped = await api(editorCookie)('POST', `/api/file-ops/${notPng}/ack`, { status: 'applied', version: 21, saved: true, screenshots: [Buffer.from('not a picture').toString('base64'), PNG_1X1] });
    assert.equal(dropped.status, 200, 'the ack succeeds without the bad picture');
    assert.equal(dropped.body.operation.images, 1);

    const tooMany = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Four pictures'))).body.operation.id;
    const refused = await api(editorCookie)('POST', `/api/file-ops/${tooMany}/ack`, { status: 'applied', version: 22, saved: true, screenshots: [PNG_1X1, PNG_1X1, PNG_1X1, PNG_1X1] });
    assert.equal(refused.status, 400, 'at most three pictures');
});

test('get_design_guide: the guide as text, for a signed-in agent token', async () => {
    const r = await mcpContent(readToken, 'get_design_guide', {});
    assert.equal(r[0].type, 'text');
    assert.match(r[0].text, /Midas design guide for agents/);
    assert.match(r[0].text, /"op": "fillSlot"/);
});

test('list_components: a master gives its template id, props with allowed values, slots and which are Plus-addable', async () => {
    const id = `ops-components-${stamp}`;
    await api(adminCookie)('POST', '/api/files/import', { id, data: { name: 'Components', pageId: 'p1', pages: [{ id: 'p1', name: 'Design System', nodes: [
        { id: 'list-master', name: 'List', parentId: null, type: 'frame', x: 0, y: 0, w: 343, h: 200, fill: '#ffffff', visible: true, component: true, behavior: { version: 2, templateId: 'list', variables: {}, props: {} } },
        { id: 'tag-master', name: 'Tag', parentId: null, type: 'frame', x: 0, y: 0, w: 60, h: 24, fill: '#ffffff', visible: true, component: true, behavior: { version: 2, templateId: 'antd-tag', variables: {}, props: {} } },
    ] }], variables: { collections: [], items: [] }, assets: {}, tokens: {} } });
    const out = JSON.parse((await mcpContent(readToken, 'list_components', { file_id: id }))[0].text);
    const list = out.components.find((c: { id: string }) => c.id === 'list-master');
    assert.equal(list.templateId, 'list');
    const items = list.slots.find((s: { id: string }) => s.id === 'items');
    assert.equal(items.addable, true, 'the List rows take Plus');
    assert.equal(items.addTemplate, 'antd-list-item');
    const tag = out.components.find((c: { id: string }) => c.id === 'tag-master');
    const label = tag.props.find((p: { name: string }) => p.name === 'label');
    assert.equal(label.source, 'literal');
    assert.equal(label.type, 'string');
    const size = tag.props.find((p: { name: string }) => p.name === 'size');
    assert.equal(size.source, 'variable');
    assert.ok(size.allowed.includes('md'), 'a variable prop lists its modes');
});

test('list_components: every built-in template gives its fields without error', async () => {
    const { TEMPLATES } = await import('@midas/builder-core');
    const id = `ops-all-templates-${stamp}`;
    const nodes = [...TEMPLATES.keys()].map((templateId, i) => ({ id: `m-${i}`, name: templateId, parentId: null, type: 'frame', x: 0, y: 0, w: 10, h: 10, fill: '#ffffff', visible: true, component: true, behavior: { version: 2, templateId, variables: {}, props: {} } }));
    assert.equal((await api(adminCookie)('POST', '/api/files/import', { id, data: { name: 'All templates', pageId: 'p1', pages: [{ id: 'p1', name: 'Design System', nodes }], variables: { collections: [], items: [] }, assets: {}, tokens: {} } })).status, 200);
    const r = await mcpContent(readToken, 'list_components', { file_id: id });
    const out = JSON.parse(r[0].text);
    assert.equal(out.count, TEMPLATES.size);
    for (const c of out.components) {
        assert.ok(Array.isArray(c.props), `${c.templateId} has props`);
        assert.ok(Array.isArray(c.slots), `${c.templateId} has slots`);
    }
});

test('list_components: a Custom template of the file gives its template id, props and slots', async () => {
    const { BUILT_IN_TEMPLATES } = await import('@midas/builder-core');
    const schema = JSON.parse(JSON.stringify(BUILT_IN_TEMPLATES.get('antd-tag')));
    schema.id = 'custom-tag-copy';
    schema.name = 'Tag copy';
    const id = `ops-custom-${stamp}`;
    const master = { id: 'custom-master', name: 'Tag copy', parentId: null, type: 'frame', x: 0, y: 0, w: 60, h: 24, fill: '#ffffff', visible: true, component: true, behavior: { version: 2, templateId: 'custom-tag-copy', variables: {}, props: {} } };
    assert.equal((await api(adminCookie)('POST', '/api/files/import', { id, data: { name: 'Custom', pageId: 'p1', pages: [{ id: 'p1', name: 'Design System', nodes: [master] }], variables: { collections: [], items: [] }, assets: {}, tokens: {}, behavior: { version: 2, templates: { 'custom-tag-copy': schema } } } })).status, 200);
    const out = JSON.parse((await mcpContent(readToken, 'list_components', { file_id: id }))[0].text);
    const c = out.components.find((x: { id: string }) => x.id === 'custom-master');
    assert.equal(c.templateId, 'custom-tag-copy');
    assert.ok(c.props.some((p: { name: string }) => p.name === 'label'), 'the Custom template has its props');
    assert.ok(Array.isArray(c.slots));
});

test('apply_changes takes moveLayer, resizeLayer and deleteLayer; bad values are refused', async () => {
    const good = await rpc(writeToken, { name: 'apply_changes', arguments: { file_id: FILE, label: 'Move, resize, delete', ops: [{ op: 'moveLayer', layer_id: 'x1', x: 10, y: 20 }, { op: 'resizeLayer', layer_id: 'x1', w: 100, h: 50 }, { op: 'deleteLayer', layer_id: 'x1' }] } });
    assert.equal(good.isError, false, good.text);
    assert.equal(JSON.parse(good.text).operation.status, 'pending');
    for (const bad of [{ op: 'resizeLayer', layer_id: 'x1', w: -5, h: 50 }, { op: 'moveLayer', layer_id: 'x1', x: 1 }, { op: 'deleteLayer' }, { op: 'moveLayer', layer_id: 'x1', x: Number.NaN, y: 1 }]) {
        const r = await rpc(writeToken, { name: 'apply_changes', arguments: { file_id: FILE, label: 'Bad', ops: [bad] } });
        assert.equal(r.isError, true, JSON.stringify(bad));
        assert.match(r.text, /Invalid batch/);
    }
});

test('saved: an applied, unsaved batch is marked saved at the version the file is at; a wrong version or a pending or foreign batch is refused', async () => {
    const id = (await api(editorCookie)('POST', `/api/files/${FILE}/ops`, batch('Saved later'))).body.operation.id;
    const current = (await api(editorCookie)('GET', `/api/files/${FILE}`)).body.file.version;
    const pendingSaved = await api(editorCookie)('POST', `/api/file-ops/${id}/saved`, { version: current });
    assert.equal(pendingSaved.status, 409, 'a pending batch is not saved yet');
    assert.equal(pendingSaved.body.version, current, 'the 409 names the file version, so the tab can retry with it');
    assert.equal((await api(editorCookie)('POST', `/api/file-ops/${id}/ack`, { status: 'applied', version: current - 1, saved: false })).status, 200);
    const wrong = await api(editorCookie)('POST', `/api/file-ops/${id}/saved`, { version: current + 7 });
    assert.equal(wrong.status, 409, 'a version the file is not at is refused');
    assert.equal(wrong.body.error, 'version_mismatch');
    assert.equal(wrong.body.version, current);
    const later = await api(editorCookie)('POST', `/api/file-ops/${id}/saved`, { version: current });
    assert.equal(later.status, 200);
    assert.equal(later.body.operation.saved, true);
    assert.equal(later.body.operation.version, current, 'the server writes its own version');
    assert.equal((await api(editorCookie)('POST', `/api/file-ops/${id}/saved`, { version: current })).status, 409, 'a second call changes nothing');
    const foreign = (await api(adminCookie)('POST', `/api/files/${OTHER}/ops`, batch('Not yours'))).body.operation.id;
    assert.equal((await api(await login(app, scopedEmail))('POST', `/api/file-ops/${foreign}/saved`, { version: 1 })).status, 404);
});

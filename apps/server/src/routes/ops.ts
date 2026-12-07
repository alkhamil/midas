// Queued changes for a design file (see lib/file-ops.ts): the browser side of the agent write path.
import { and, eq, exists, isNull, or, sql } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { db } from '../db/index.js';
import { designFiles, fileOps } from '../db/schema.js';
import { requireUser } from '../lib/auth.js';
import { batchSchema, createOperation, dispatch, expireOps, keepScreenshot, opView, released, subscribe, unsubscribe, type OpRow } from '../lib/file-ops.js';
import { findFile } from './files.js';

const ALLOWED = (role: string) => role === 'admin' || role === 'editor';

async function writableFile(req: FastifyRequest, reply: FastifyReply, fileId: string) {
    if (!ALLOWED(req.user!.role)) {
        reply.code(403).send({ error: 'forbidden', message: 'Only an editor or an administrator can change files' });
        return null;
    }
    const f = await findFile(req, fileId);
    if (!f) reply.code(404).send({ error: 'not_found', message: 'File not found' });
    return f;
}

export async function opsRoutes(app: FastifyInstance) {
    app.addHook('preHandler', requireUser);

    // Queue a batch. The Studio tab with this file open applies it; nothing is written here.
    app.post<{ Params: { id: string } }>('/api/files/:id/ops', async (req, reply) => {
        const body = batchSchema.safeParse(req.body);
        if (!body.success)
            return reply.code(400).send({ error: 'invalid', message: body.error.issues[0].message });
        if (!(await writableFile(req, reply, req.params.id))) return;
        const row = await createOperation(req.user!.id, req.params.id, body.data.label, body.data.ops);
        return reply.code(202).send({ operation: opView(row) });
    });

    // The live feed of a file for an open Studio tab. Batches arrive as `op` events; the id of each is its operation id.
    app.get<{ Params: { id: string } }>('/api/files/:id/ops/stream', async (req, reply) => {
        if (!(await writableFile(req, reply, req.params.id))) return;
        const fileId = req.params.id;
        reply.hijack();
        const raw = reply.raw;
        raw.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
        raw.write(': open\n\n'); // headers go out now: a client sees the stream open, not at the first heartbeat
        const stream = subscribe(fileId, (row: OpRow) => {
            raw.write(`id: ${row.id}\nevent: op\ndata: ${JSON.stringify({ ...opView(row), ops: row.batch })}\n\n`);
        });
        const beat = setInterval(() => raw.write(': ping\n\n'), 20_000);
        req.raw.on('close', () => {
            clearInterval(beat);
            void unsubscribe(stream);
        });
        // Batches still waiting (queued while no tab had the file, or held by a tab that closed) go to this one.
        await dispatch(fileId);
    });

    // The Studio reports what it did with a batch. Only a pending batch takes an ack.
    app.post<{ Params: { opId: string } }>('/api/file-ops/:opId/ack', async (req, reply) => {
        const body = z.object({
            status: z.enum(['applied', 'rejected']),
            reason: z.string().max(500).optional(),
            version: z.number().int().optional(),
            saved: z.boolean().optional(),
            created: z.record(z.string().regex(/^\d+$/), z.string().min(1).max(64)).optional(),
            /** base64 PNGs of the top-level frames the batch touched, at most three; one that is not a usable PNG is dropped (not an error). */
            screenshots: z.array(z.string().max(4_000_000)).max(3).optional(),
        }).safeParse(req.body);
        if (!body.success)
            return reply.code(400).send({ error: 'invalid', message: body.error.issues[0].message });
        const [op] = await db.select().from(fileOps).where(eq(fileOps.id, req.params.opId)).limit(1);
        if (!op || !(await findFile(req, op.fileId)))
            return reply.code(404).send({ error: 'not_found', message: 'Operation not found' });
        await expireOps(op.fileId);
        // The picture is stored only once the batch is known to be pending: a refused ack leaves no object behind.
        const [settled] = await db.update(fileOps)
            .set({ status: body.data.status, reason: body.data.reason ?? null, version: body.data.version ?? null, saved: body.data.saved ?? null, created: body.data.created ?? null })
            .where(and(eq(fileOps.id, op.id), eq(fileOps.status, 'pending')))
            .returning();
        if (!settled) {
            // The Studio sent the same ack again (its first answer was lost): the stored operation answers, nothing is applied twice.
            const [current] = await db.select().from(fileOps).where(eq(fileOps.id, op.id)).limit(1);
            if (current.status === body.data.status)
                return { operation: opView(current) };
            return reply.code(409).send({ error: 'not_pending', message: `The operation is ${current.status}, not pending` });
        }
        const screenshotKeys: string[] = [];
        for (const [i, shot] of (body.data.screenshots ?? []).entries()) {
            const key = await keepScreenshot(`${op.id}-${i}`, shot);
            if (key) screenshotKeys.push(key);
        }
        const row = screenshotKeys.length ? (await db.update(fileOps).set({ screenshotKeys }).where(eq(fileOps.id, op.id)).returning())[0] : settled;
        released(op.id);
        return { operation: opView(row) };
    });

    // The Studio saved a batch it had acked before the save went through: the batch is saved now, at this version.
    app.post<{ Params: { opId: string } }>('/api/file-ops/:opId/saved', async (req, reply) => {
        const body = z.object({ version: z.number().int() }).safeParse(req.body);
        if (!body.success)
            return reply.code(400).send({ error: 'invalid', message: body.error.issues[0].message });
        const [op] = await db.select().from(fileOps).where(eq(fileOps.id, req.params.opId)).limit(1);
        const file = op && (await findFile(req, op.fileId));
        if (!op || !file)
            return reply.code(404).send({ error: 'not_found', message: 'Operation not found' });
        // The version is the file's own, never the client's: the client only says which one it believes is saved.
        if (body.data.version !== file.version)
            return reply.code(409).send({ error: 'version_mismatch', message: `The file is at version ${file.version}`, version: file.version });
        // The file's version is read in the same statement that checks it, so a save between the two cannot slip in.
        const [row] = await db.update(fileOps)
            .set({ saved: true, version: sql`(select ${designFiles.version} from ${designFiles} where ${designFiles.id} = ${fileOps.fileId})` })
            .where(and(
                eq(fileOps.id, op.id), eq(fileOps.status, 'applied'), or(isNull(fileOps.saved), eq(fileOps.saved, false)),
                exists(db.select({ one: sql`1` }).from(designFiles).where(and(eq(designFiles.id, fileOps.fileId), eq(designFiles.version, body.data.version)))),
            ))
            .returning();
        if (!row)
            return reply.code(409).send({ error: 'not_unsaved', message: 'Only an applied batch that is not saved yet can be marked saved', version: file.version });
        return { operation: opView(row) };
    });
}

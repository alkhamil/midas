// Batches of changes an agent queues for a design file. The server only stores and routes them: the Studio tab that has the file open
// applies a batch as one undo step (or rejects it whole) and acks the result. Expiry is lazy: a pending batch older than OP_TTL_MS is
// marked expired the next time anything looks at it. Routing lives in memory, so it holds for one server process.
import { and, asc, eq, lt } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.js';
import { fileOps } from '../db/schema.js';
import { putObject } from './s3.js';

export const OP_TTL_MS = 10 * 60_000;
export const MAX_OPS = 50;

const id = z.string().min(1).max(64);
const prop = z.string().min(1).max(60);
export const opSchema = z.discriminatedUnion('op', [
    z.object({ op: z.literal('addLayer'), id, parent_id: id.optional(), kind: z.enum(['frame', 'text']), name: z.string().max(120).optional(), x: z.number().optional(), y: z.number().optional(), w: z.number().positive().optional(), h: z.number().positive().optional(), text: z.string().max(2000).optional() }),
    z.object({ op: z.literal('setProp'), layer_id: id, prop, value: z.union([z.string().max(2000), z.number(), z.boolean()]) }),
    z.object({ op: z.literal('insertInstance'), id, component_id: id, parent_id: id.optional(), x: z.number().optional(), y: z.number().optional() }),
    z.object({ op: z.literal('fillSlot'), layer_id: id, slot: prop }),
    z.object({ op: z.literal('bindVariable'), layer_id: id, prop, variable_id: id }),
    z.object({ op: z.literal('moveLayer'), layer_id: id, x: z.number().finite(), y: z.number().finite() }),
    z.object({ op: z.literal('resizeLayer'), layer_id: id, w: z.number().positive().max(100_000), h: z.number().positive().max(100_000) }),
    z.object({ op: z.literal('deleteLayer'), layer_id: id }),
]);
export const batchSchema = z.object({ label: z.string().trim().min(1).max(120), ops: z.array(opSchema).min(1).max(MAX_OPS) });
export type Op = z.infer<typeof opSchema>;
export type OpRow = typeof fileOps.$inferSelect;

/** The largest screenshot kept (decoded PNG bytes). A bigger one is dropped: the ack still succeeds. */
const SCREENSHOT_MAX = 2 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Stores a PNG the Studio rendered for a batch. Returns its key, or null when it is not a PNG of a usable size or the upload fails. */
export async function keepScreenshot(name: string, base64: string): Promise<string | null> {
    const buf = Buffer.from(base64, 'base64');
    if (!buf.length || buf.length > SCREENSHOT_MAX || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
    const key = `file-ops/${name}.png`;
    try {
        await putObject(key, buf, 'image/png');
        return key;
    }
    catch (e) {
        console.warn(`Screenshot ${name} was not stored: ${(e as Error).message}`);
        return null;
    }
}

/** What a client sees of a batch. `created` maps op index -> layer id; `saved` is null until the Studio acks. */
export const opView = (row: OpRow) => ({
    id: row.id, label: row.label, status: row.status, reason: row.reason, version: row.version,
    created: row.created ?? null, saved: row.saved ?? null, images: row.screenshotKeys?.length ?? 0,
    created_at: row.createdAt.toISOString(), expires_at: new Date(row.createdAt.getTime() + OP_TTL_MS).toISOString(),
});

/** Marks pending batches older than the TTL as expired (of one file, or of all). */
export async function expireOps(fileId?: string): Promise<void> {
    await db.update(fileOps).set({ status: 'expired', reason: 'Not applied within 10 minutes' })
        .where(and(eq(fileOps.status, 'pending'), lt(fileOps.createdAt, new Date(Date.now() - OP_TTL_MS)), fileId ? eq(fileOps.fileId, fileId) : undefined));
}

// Open Studio streams per file, and which stream holds each batch now. A batch goes to one stream at a time: a second tab does not get
// it while the first has it, and it goes to another stream if the first closes before acking.
interface Stream { fileId: string; send: (row: OpRow) => void }
const streams = new Map<string, Stream[]>();
const holder = new Map<string, Stream>(); // operation id -> the stream that has it

/** The number of Studio streams open on a file: 0 means nothing will apply a batch yet. */
export const openTabsOf = (fileId: string) => streams.get(fileId)?.length ?? 0;

/** Sends every pending, unheld batch of the file to a stream that is open (the earliest one). */
export async function dispatch(fileId: string): Promise<void> {
    const open = streams.get(fileId) ?? [];
    if (!open.length) return;
    await expireOps(fileId);
    const rows = await db.select().from(fileOps).where(and(eq(fileOps.fileId, fileId), eq(fileOps.status, 'pending'))).orderBy(asc(fileOps.createdAt));
    for (const row of rows) {
        if (holder.has(row.id)) continue;
        const stream = open[0]; // shortcut: first open tab takes every batch, no load balancing, upgrade if several tabs must share the queue
        holder.set(row.id, stream);
        stream.send(row);
    }
}

export function subscribe(fileId: string, send: Stream['send']): Stream {
    const stream: Stream = { fileId, send };
    streams.set(fileId, [...(streams.get(fileId) ?? []), stream]);
    return stream;
}

/** A stream closed: its batches go back to the pool and the other open streams of the file get them. */
export async function unsubscribe(stream: Stream): Promise<void> {
    const rest = (streams.get(stream.fileId) ?? []).filter(s => s !== stream);
    if (rest.length) streams.set(stream.fileId, rest);
    else streams.delete(stream.fileId);
    for (const [opId, held] of holder)
        if (held === stream) holder.delete(opId);
    await dispatch(stream.fileId);
}

/** The batch is acked (applied or rejected): it no longer routes anywhere. */
export const released = (opId: string) => holder.delete(opId);

export async function createOperation(createdBy: string, fileId: string, label: string, ops: Op[]): Promise<OpRow> {
    const [row] = await db.insert(fileOps).values({ fileId, label, batch: ops, createdBy }).returning();
    await dispatch(fileId);
    return row;
}


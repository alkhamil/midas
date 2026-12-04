import fastifyCompress from '@fastify/compress';
import cookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyError } from 'fastify';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { constants as zlibConstants } from 'node:zlib';
import { config } from './config.js';
import { loadUser } from './lib/auth.js';
import { authRoutes } from './routes/auth.js';
import { docsRoutes } from './routes/docs.js';
import { fileRoutes } from './routes/files.js';
import { kvRoutes } from './routes/kv.js';
import { libraryRoutes } from './routes/libraries.js';
import { mcpRoutes } from './routes/mcp.js';
import { opsRoutes } from './routes/ops.js';
import { registryRoutes } from './routes/registry.js';
import { tokenRoutes } from './routes/tokens.js';
import { userRoutes } from './routes/users.js';

export async function buildApp() {
    // trustProxy: behind a hosting proxy the request arrives over http; honour X-Forwarded-* so Secure cookies and URLs are right.
    const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? 'info' }, bodyLimit: config.bodyLimit, trustProxy: true });
    await app.register(cookie);
    // Pages of a big file are tens of MB of JSON that shrinks ~10x: gzip/br for every compressible response (images are skipped by content type).
    await app.register(fastifyCompress, { threshold: 1024, encodings: ['br', 'gzip'], brotliOptions: { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } }, zlibOptions: { level: 6 } });
    // Every 5xx is logged with its route and error (a bare 500 used to leave no trace on the server).
    app.setErrorHandler((err: FastifyError, req, reply) => {
        const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
        req.log.error({ route: `${req.method} ${req.url.split('?')[0]}`, status, err: { message: err.message, stack: err.stack } }, 'request failed');
        if (reply.sent) return;
        return reply.code(status).send(status === 500 ? { error: 'internal', message: 'The server could not finish this request. The details are in the server log.' } : { error: err.code || 'error', message: err.message });
    });
    app.addHook('onResponse', async (req, reply) => {
        if (reply.statusCode >= 500) req.log.error({ route: `${req.method} ${req.url.split('?')[0]}`, status: reply.statusCode }, 'server error response');
    });
    app.addHook('onRequest', async req => loadUser(req));
    // View-only accounts can read and keep their own editor state (kv) and sign out; every other write is refused.
    app.addHook('preHandler', async (req, reply) => {
        if (req.user?.role !== 'viewer' || ['GET', 'HEAD', 'OPTIONS'].includes(req.method))
            return;
        const path = req.url.split('?')[0];
        if (path === '/mcp' || path === '/api/auth/logout' || path === '/api/auth/password' || path.startsWith('/api/kv') || (req.method === 'PATCH' && path.startsWith('/api/files/')))
            return;
        return reply.code(403).send({ error: 'view_only', message: 'Your account can view but not change files.' });
    });
    app.get('/api/health', async () => ({ ok: true }));
    await app.register(authRoutes);
    await app.register(fileRoutes);
    await app.register(opsRoutes);
    await app.register(kvRoutes);
    await app.register(libraryRoutes);
    await app.register(userRoutes);
    await app.register(tokenRoutes);
    await app.register(mcpRoutes);
    await app.register(registryRoutes);
    await app.register(docsRoutes);
    // Studio (static build) on the same origin as the API: one service to host, and the session cookie just works.
    const studio = config.studioDist || fileURLToPath(new URL('../../studio/dist', import.meta.url));
    if (existsSync(studio)) {
        await app.register(fastifyStatic, { root: studio, wildcard: false });
        // Deep links such as /file/<id>?page=… are client routes: answer with the app shell (never for /api).
        app.setNotFoundHandler((req, reply) => {
            if (req.method === 'GET' && !req.url.startsWith('/api/')) return reply.sendFile('index.html');
            return reply.code(404).send({ error: 'Not found' });
        });
    }
    return app;
}

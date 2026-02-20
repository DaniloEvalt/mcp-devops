import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { InMemoryEventStore } from '@modelcontextprotocol/sdk/examples/shared/inMemoryEventStore.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import { createMcpServer } from './server.js';
import { closeAllConnections } from './ssh/connection.js';
import { initDatabase, closeDatabase } from './database.js';
import { mcpAuthMiddleware } from './auth.js';
import { createAdminRouter } from './admin-api.js';
import { startAuditPurgeScheduler, stopAuditPurgeScheduler } from './audit.js';
import { runWithUserContext } from './ssh/user-context.js';
export async function startHttpServer(port) {
    await initDatabase();
    startAuditPurgeScheduler();
    const server = createMcpServer();
    const app = express();
    app.use(cors());
    app.use(express.json());
    const transports = {};
    const sessionUserMap = new Map();
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const webDistPath = path.join(__dirname, '..', 'web', 'dist');
    app.use(express.static(webDistPath));
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', name: 'mcp-devops', mode: 'http', sessions: Object.keys(transports).length });
    });
    // Admin API
    app.use('/api/admin', createAdminRouter());
    // MCP endpoints with auth
    app.post('/mcp', mcpAuthMiddleware, async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            let transport;
            if (sessionId && transports[sessionId]) {
                transport = transports[sessionId];
            }
            else if (!sessionId && isInitializeRequest(req.body)) {
                const eventStore = new InMemoryEventStore();
                transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => randomUUID(),
                    enableJsonResponse: true,
                    eventStore,
                    onsessioninitialized: (sid) => {
                        transports[sid] = transport;
                        if (req.user) {
                            sessionUserMap.set(sid, { userId: req.user.id, userName: req.user.name });
                        }
                    },
                });
                transport.onclose = () => {
                    const sid = transport.sessionId;
                    if (sid) {
                        delete transports[sid];
                        sessionUserMap.delete(sid);
                    }
                };
                const userCtx = req.user
                    ? { userId: req.user.id, userName: req.user.name }
                    : { userId: 'unknown', userName: 'unknown' };
                await server.connect(transport);
                await runWithUserContext(userCtx, () => transport.handleRequest(req, res, req.body));
                return;
            }
            else {
                res.status(400).json({
                    jsonrpc: '2.0',
                    error: { code: -32000, message: 'Bad Request: No valid session ID provided' },
                    id: null,
                });
                return;
            }
            const sid = req.headers['mcp-session-id'];
            const userCtx = sessionUserMap.get(sid) || { userId: 'unknown', userName: 'unknown' };
            await runWithUserContext(userCtx, () => transport.handleRequest(req, res, req.body));
        }
        catch (error) {
            console.error('Error handling POST /mcp:', error);
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: { code: -32603, message: 'Internal server error' },
                    id: null,
                });
            }
        }
    });
    app.get('/mcp', mcpAuthMiddleware, async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            if (!sessionId || !transports[sessionId]) {
                res.status(400).send('Invalid or missing session ID');
                return;
            }
            const userCtx = sessionUserMap.get(sessionId) || { userId: 'unknown', userName: 'unknown' };
            await runWithUserContext(userCtx, () => transports[sessionId].handleRequest(req, res));
        }
        catch (error) {
            console.error('Error handling GET /mcp:', error);
            if (!res.headersSent) {
                res.status(500).send('Internal server error');
            }
        }
    });
    app.delete('/mcp', mcpAuthMiddleware, async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            if (!sessionId || !transports[sessionId]) {
                res.status(400).send('Invalid or missing session ID');
                return;
            }
            await transports[sessionId].handleRequest(req, res);
        }
        catch (error) {
            console.error('Error handling DELETE /mcp:', error);
            if (!res.headersSent) {
                res.status(500).send('Error processing session termination');
            }
        }
    });
    // SPA fallback: serve index.html for any non-API route
    app.get('*', (_req, res) => {
        res.sendFile(path.join(webDistPath, 'index.html'), (err) => {
            if (err) {
                res.status(404).send('Not found');
            }
        });
    });
    const httpServer = app.listen(port, () => {
        console.log(`mcp-devops HTTP server listening on http://0.0.0.0:${port}`);
        console.log(`MCP endpoint: http://0.0.0.0:${port}/mcp`);
        console.log(`Admin panel: http://0.0.0.0:${port}/`);
        console.log(`Admin API: http://0.0.0.0:${port}/api/admin/*`);
        console.log(`Health check: http://0.0.0.0:${port}/health`);
    });
    const shutdown = async () => {
        console.log('Shutting down mcp-devops HTTP server...');
        stopAuditPurgeScheduler();
        for (const sid of Object.keys(transports)) {
            try {
                await transports[sid].close();
                delete transports[sid];
                sessionUserMap.delete(sid);
            }
            catch { /* ignore */ }
        }
        closeAllConnections();
        closeDatabase();
        httpServer.close();
        await server.close();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
//# sourceMappingURL=http.js.map
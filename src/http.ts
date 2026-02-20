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
import { mcpAuthMiddleware, type AuthenticatedRequest } from './auth.js';
import { createAdminRouter } from './admin-api.js';
import { startAuditPurgeScheduler, stopAuditPurgeScheduler } from './audit.js';
import { setGlobalUserContext } from './ssh/user-context.js';

export async function startHttpServer(port: number): Promise<void> {
  await initDatabase();
  startAuditPurgeScheduler();

  const app = express();
  app.use(cors());
  app.use(express.json());

  const transports: Record<string, StreamableHTTPServerTransport> = {};
  const mcpServers: Record<string, ReturnType<typeof createMcpServer>> = {};
  const sessionUserMap = new Map<string, { userId: string; userName: string }>();

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const webDistPath = path.join(__dirname, '..', 'web', 'dist');
  app.use(express.static(webDistPath));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', name: 'mcp-devops', mode: 'http', sessions: Object.keys(transports).length });
  });

  app.use('/api/admin', createAdminRouter());

  app.post('/mcp', mcpAuthMiddleware, async (req: AuthenticatedRequest, res) => {
    try {
      const sessionId = req.headers['mcp-session-id'] as string | undefined;
      let transport: StreamableHTTPServerTransport;

      if (sessionId && transports[sessionId]) {
        transport = transports[sessionId];
        const userCtx = sessionUserMap.get(sessionId);
        if (userCtx) setGlobalUserContext(userCtx);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      if (!sessionId && isInitializeRequest(req.body)) {
        const eventStore = new InMemoryEventStore();
        const mcpServer = createMcpServer();
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          enableJsonResponse: true,
          eventStore,
          onsessioninitialized: (sid) => {
            transports[sid] = transport;
            mcpServers[sid] = mcpServer;
            if (req.user) {
              sessionUserMap.set(sid, { userId: req.user.id, userName: req.user.name });
            }
          },
        });

        transport.onclose = () => {
          const sid = transport.sessionId;
          if (sid) {
            delete transports[sid];
            delete mcpServers[sid];
            sessionUserMap.delete(sid);
          }
        };

        if (req.user) {
          setGlobalUserContext({ userId: req.user.id, userName: req.user.name });
        }

        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Bad Request: No valid session ID provided' },
        id: null,
      });
    } catch (error) {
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

  app.get('/mcp', mcpAuthMiddleware, async (req: AuthenticatedRequest, res) => {
    try {
      const sessionId = req.headers['mcp-session-id'] as string | undefined;
      if (!sessionId || !transports[sessionId]) {
        res.status(400).send('Invalid or missing session ID');
        return;
      }
      const userCtx = sessionUserMap.get(sessionId);
      if (userCtx) setGlobalUserContext(userCtx);
      await transports[sessionId].handleRequest(req, res);
    } catch (error) {
      console.error('Error handling GET /mcp:', error);
      if (!res.headersSent) {
        res.status(500).send('Internal server error');
      }
    }
  });

  app.delete('/mcp', mcpAuthMiddleware, async (req: AuthenticatedRequest, res) => {
    try {
      const sessionId = req.headers['mcp-session-id'] as string | undefined;
      if (!sessionId || !transports[sessionId]) {
        res.status(400).send('Invalid or missing session ID');
        return;
      }
      await transports[sessionId].handleRequest(req, res);
    } catch (error) {
      console.error('Error handling DELETE /mcp:', error);
      if (!res.headersSent) {
        res.status(500).send('Error processing session termination');
      }
    }
  });

  app.use((_req, res) => {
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
    console.log(`Health check: http://0.0.0.0:${port}/health`);
  });

  const shutdown = async () => {
    console.log('Shutting down mcp-devops HTTP server...');
    stopAuditPurgeScheduler();
    for (const sid of Object.keys(transports)) {
      try {
        await transports[sid].close();
        delete transports[sid];
        if (mcpServers[sid]) {
          await mcpServers[sid].close();
          delete mcpServers[sid];
        }
        sessionUserMap.delete(sid);
      } catch { /* ignore */ }
    }
    closeAllConnections();
    closeDatabase();
    httpServer.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startHttpServer = startHttpServer;
const express_1 = __importDefault(require("express"));
const node_crypto_1 = require("node:crypto");
const streamableHttp_js_1 = require("@modelcontextprotocol/sdk/server/streamableHttp.js");
const inMemoryEventStore_js_1 = require("@modelcontextprotocol/sdk/examples/shared/inMemoryEventStore.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const server_js_1 = require("./server.js");
const connection_js_1 = require("./ssh/connection.js");
async function startHttpServer(port) {
    const server = (0, server_js_1.createMcpServer)();
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    const transports = {};
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', name: 'mcp-devops', mode: 'http', sessions: Object.keys(transports).length });
    });
    app.post('/mcp', async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            let transport;
            if (sessionId && transports[sessionId]) {
                transport = transports[sessionId];
            }
            else if (!sessionId && (0, types_js_1.isInitializeRequest)(req.body)) {
                const eventStore = new inMemoryEventStore_js_1.InMemoryEventStore();
                transport = new streamableHttp_js_1.StreamableHTTPServerTransport({
                    sessionIdGenerator: () => (0, node_crypto_1.randomUUID)(),
                    enableJsonResponse: true,
                    eventStore,
                    onsessioninitialized: (sid) => {
                        transports[sid] = transport;
                    },
                });
                transport.onclose = () => {
                    const sid = transport.sessionId;
                    if (sid && transports[sid]) {
                        delete transports[sid];
                    }
                };
                await server.connect(transport);
                await transport.handleRequest(req, res, req.body);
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
            await transport.handleRequest(req, res, req.body);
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
    app.get('/mcp', async (req, res) => {
        try {
            const sessionId = req.headers['mcp-session-id'];
            if (!sessionId || !transports[sessionId]) {
                res.status(400).send('Invalid or missing session ID');
                return;
            }
            await transports[sessionId].handleRequest(req, res);
        }
        catch (error) {
            console.error('Error handling GET /mcp:', error);
            if (!res.headersSent) {
                res.status(500).send('Internal server error');
            }
        }
    });
    app.delete('/mcp', async (req, res) => {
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
    const httpServer = app.listen(port, () => {
        console.log(`mcp-devops HTTP server listening on http://0.0.0.0:${port}`);
        console.log(`MCP endpoint: http://0.0.0.0:${port}/mcp`);
        console.log(`Health check: http://0.0.0.0:${port}/health`);
    });
    const shutdown = async () => {
        console.log('Shutting down mcp-devops HTTP server...');
        for (const sid of Object.keys(transports)) {
            try {
                await transports[sid].close();
                delete transports[sid];
            }
            catch { /* ignore */ }
        }
        (0, connection_js_1.closeAllConnections)();
        httpServer.close();
        await server.close();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
//# sourceMappingURL=http.js.map
#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { closeAllConnections } from './ssh/connection.js';
import { createMcpServer } from './server.js';
import { startHttpServer } from './http.js';
import { initDatabase, closeDatabase } from './database.js';
import { startAuditPurgeScheduler, stopAuditPurgeScheduler } from './audit.js';
function parseArgs() {
    const args = process.argv.slice(2);
    let mode = 'stdio';
    let port = 3000;
    for (const arg of args) {
        if (arg === '--http' || arg === '--mode=http')
            mode = 'http';
        if (arg === '--stdio' || arg === '--mode=stdio')
            mode = 'stdio';
        if (arg.startsWith('--port='))
            port = parseInt(arg.split('=')[1], 10);
    }
    if (process.env.MCP_MODE === 'http')
        mode = 'http';
    if (process.env.MCP_PORT)
        port = parseInt(process.env.MCP_PORT, 10);
    return { mode, port };
}
const { mode, port } = parseArgs();
if (mode === 'http') {
    startHttpServer(port).catch((err) => {
        console.error('Fatal error starting HTTP server:', err);
        closeAllConnections();
        closeDatabase();
        process.exit(1);
    });
}
else {
    const server = createMcpServer();
    async function main() {
        await initDatabase();
        startAuditPurgeScheduler();
        const transport = new StdioServerTransport();
        await server.connect(transport);
        console.error('mcp-devops server running on stdio');
    }
    function cleanup() {
        console.error('Shutting down mcp-devops...');
        stopAuditPurgeScheduler();
        closeAllConnections();
        closeDatabase();
        process.exit(0);
    }
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('exit', () => {
        closeAllConnections();
        closeDatabase();
    });
    main().catch((err) => {
        console.error('Fatal error:', err);
        closeAllConnections();
        closeDatabase();
        process.exit(1);
    });
}
//# sourceMappingURL=index.js.map
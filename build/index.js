#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const connection_js_1 = require("./ssh/connection.js");
const server_js_1 = require("./server.js");
const http_js_1 = require("./http.js");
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
    (0, http_js_1.startHttpServer)(port).catch((err) => {
        console.error('Fatal error starting HTTP server:', err);
        (0, connection_js_1.closeAllConnections)();
        process.exit(1);
    });
}
else {
    const server = (0, server_js_1.createMcpServer)();
    async function main() {
        const transport = new stdio_js_1.StdioServerTransport();
        await server.connect(transport);
        console.error('mcp-devops server running on stdio');
    }
    function cleanup() {
        console.error('Shutting down mcp-devops...');
        (0, connection_js_1.closeAllConnections)();
        process.exit(0);
    }
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    process.on('exit', () => (0, connection_js_1.closeAllConnections)());
    main().catch((err) => {
        console.error('Fatal error:', err);
        (0, connection_js_1.closeAllConnections)();
        process.exit(1);
    });
}
//# sourceMappingURL=index.js.map
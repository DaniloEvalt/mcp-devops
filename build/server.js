import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerHostTools } from './tools/hosts.js';
import { registerExecTool } from './tools/exec.js';
import { registerDiskTool } from './tools/disk.js';
import { registerCpuTool } from './tools/cpu.js';
import { registerMemoryTool } from './tools/memory.js';
import { registerServiceTool } from './tools/services.js';
import { registerNginxTool } from './tools/nginx.js';
import { registerApacheTool } from './tools/apache.js';
import { registerNetworkTool } from './tools/network.js';
import { registerLogsTool } from './tools/logs.js';
export function createMcpServer() {
    const server = new McpServer({
        name: 'mcp-devops',
        version: '1.0.0',
    });
    registerHostTools(server);
    registerExecTool(server);
    registerDiskTool(server);
    registerCpuTool(server);
    registerMemoryTool(server);
    registerServiceTool(server);
    registerNginxTool(server);
    registerApacheTool(server);
    registerNetworkTool(server);
    registerLogsTool(server);
    return server;
}
//# sourceMappingURL=server.js.map
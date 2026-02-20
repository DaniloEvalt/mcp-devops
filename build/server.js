"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMcpServer = createMcpServer;
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const hosts_js_1 = require("./tools/hosts.js");
const exec_js_1 = require("./tools/exec.js");
const disk_js_1 = require("./tools/disk.js");
const cpu_js_1 = require("./tools/cpu.js");
const memory_js_1 = require("./tools/memory.js");
const services_js_1 = require("./tools/services.js");
const nginx_js_1 = require("./tools/nginx.js");
const apache_js_1 = require("./tools/apache.js");
const network_js_1 = require("./tools/network.js");
const logs_js_1 = require("./tools/logs.js");
function createMcpServer() {
    const server = new mcp_js_1.McpServer({
        name: 'mcp-devops',
        version: '1.0.0',
    });
    (0, hosts_js_1.registerHostTools)(server);
    (0, exec_js_1.registerExecTool)(server);
    (0, disk_js_1.registerDiskTool)(server);
    (0, cpu_js_1.registerCpuTool)(server);
    (0, memory_js_1.registerMemoryTool)(server);
    (0, services_js_1.registerServiceTool)(server);
    (0, nginx_js_1.registerNginxTool)(server);
    (0, apache_js_1.registerApacheTool)(server);
    (0, network_js_1.registerNetworkTool)(server);
    (0, logs_js_1.registerLogsTool)(server);
    return server;
}
//# sourceMappingURL=server.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerNetworkTool = registerNetworkTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerNetworkTool(server) {
    server.tool('check_port', 'Check if a specific port is listening on a remote host. Returns process information bound to that port.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
        port: zod_1.z.number().describe('Port number to check'),
    }, async ({ host_id, port }) => {
        const cmd = [
            `echo "=== Port ${port} Status ==="`,
            `ss -tlnp | head -1`,
            `ss -tlnp | grep ':${port} ' || echo "Port ${port} is NOT listening"`,
        ].join(' && ');
        const result = await (0, executor_js_1.execOnHost)(host_id, cmd);
        let output = `=== Port ${port} on '${host_id}' ===\n`;
        output += result.stdout;
        if (result.stderr)
            output += '\n' + result.stderr;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=network.js.map
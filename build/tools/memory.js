"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerMemoryTool = registerMemoryTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerMemoryTool(server) {
    server.tool('check_memory', 'Check memory (RAM and swap) usage on a remote host. Returns total, used, free, and available memory.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
    }, async ({ host_id }) => {
        const cmd = [
            'echo "=== Memory Usage ==="',
            'free -h',
            'echo "=== Top 5 Memory Processes ==="',
            'ps aux --sort=-%mem | head -6',
        ].join(' && ');
        const result = await (0, executor_js_1.execOnHost)(host_id, cmd);
        let output = `=== Memory Status on '${host_id}' ===\n`;
        if (result.code !== 0) {
            output += `Error: ${result.stderr || result.stdout}`;
        }
        else {
            output += result.stdout;
        }
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=memory.js.map
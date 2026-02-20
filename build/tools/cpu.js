"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCpuTool = registerCpuTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerCpuTool(server) {
    server.tool('check_cpu', 'Check CPU usage and load average on a remote host. Returns processor count, load averages, and top CPU-consuming processes.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
    }, async ({ host_id }) => {
        const cmd = [
            'echo "=== CPU Info ==="',
            'nproc',
            'echo "=== Load Average ==="',
            'cat /proc/loadavg',
            'echo "=== Uptime ==="',
            'uptime',
            'echo "=== Top 5 CPU Processes ==="',
            'ps aux --sort=-%cpu | head -6',
        ].join(' && ');
        const result = await (0, executor_js_1.execOnHost)(host_id, cmd);
        let output = `=== CPU Status on '${host_id}' ===\n`;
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
//# sourceMappingURL=cpu.js.map
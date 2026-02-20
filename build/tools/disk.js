"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerDiskTool = registerDiskTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerDiskTool(server) {
    server.tool('check_disk', 'Check disk usage on a remote host. Returns filesystem usage including size, used, available, and percentage.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
        path: zod_1.z.string().default('/').describe('Filesystem path to check (default: /)'),
    }, async ({ host_id, path: fsPath }) => {
        const result = await (0, executor_js_1.execOnHost)(host_id, `df -h ${fsPath} && echo "---INODES---" && df -ih ${fsPath}`);
        let output = `=== Disk Usage on '${host_id}' (${fsPath}) ===\n`;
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
//# sourceMappingURL=disk.js.map
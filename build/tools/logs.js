"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerLogsTool = registerLogsTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerLogsTool(server) {
    server.tool('get_logs', 'Retrieve recent log lines for a systemd service on a remote host using journalctl.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
        service_name: zod_1.z.string().describe('Name of the systemd service (e.g. "nginx", "apache2", "mysql")'),
        lines: zod_1.z.number().default(50).describe('Number of log lines to retrieve (default: 50)'),
    }, async ({ host_id, service_name, lines }) => {
        const safeName = service_name.replace(/[^a-zA-Z0-9._@:-]/g, '');
        const safeLines = Math.min(Math.max(1, lines), 500);
        const result = await (0, executor_js_1.execOnHost)(host_id, `journalctl -u ${safeName} -n ${safeLines} --no-pager 2>&1`);
        let output = `=== Last ${safeLines} log lines for '${safeName}' on '${host_id}' ===\n`;
        output += result.stdout;
        if (result.stderr)
            output += '\n' + result.stderr;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=logs.js.map
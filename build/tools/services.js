"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerServiceTool = registerServiceTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerServiceTool(server) {
    server.tool('check_service', 'Check if a systemd service is running on a remote host. Returns the service status, active state, and recent log lines.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
        service_name: zod_1.z.string().describe('Name of the systemd service (e.g. "nginx", "apache2", "mysql")'),
    }, async ({ host_id, service_name }) => {
        const safeName = service_name.replace(/[^a-zA-Z0-9._@:-]/g, '');
        const cmd = [
            `echo "=== Service: ${safeName} ==="`,
            `systemctl is-active ${safeName} 2>/dev/null || true`,
            `echo "=== Status ==="`,
            `systemctl status ${safeName} --no-pager -l 2>&1 || true`,
        ].join(' && ');
        const result = await (0, executor_js_1.execOnHost)(host_id, cmd);
        let output = `=== Service '${safeName}' on '${host_id}' ===\n`;
        output += result.stdout;
        if (result.stderr)
            output += '\n' + result.stderr;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=services.js.map
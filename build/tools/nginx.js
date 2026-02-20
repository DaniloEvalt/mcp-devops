"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerNginxTool = registerNginxTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerNginxTool(server) {
    server.tool('test_nginx_config', 'Test NGINX configuration syntax on a remote host. Runs "nginx -t" and returns whether the configuration is valid.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
    }, async ({ host_id }) => {
        const result = await (0, executor_js_1.execOnHost)(host_id, 'nginx -t 2>&1');
        const isValid = result.stdout.includes('syntax is ok') && result.stdout.includes('test is successful');
        let output = `=== NGINX Config Test on '${host_id}' ===\n`;
        output += `Status: ${isValid ? 'VALID' : 'INVALID'}\n\n`;
        output += result.stdout;
        if (result.stderr)
            output += '\n' + result.stderr;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=nginx.js.map
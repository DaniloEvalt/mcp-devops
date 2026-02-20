"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerApacheTool = registerApacheTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerApacheTool(server) {
    server.tool('test_apache_config', 'Test Apache HTTP Server configuration syntax on a remote host. Runs "apachectl configtest" and returns whether the configuration is valid.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
    }, async ({ host_id }) => {
        const result = await (0, executor_js_1.execOnHost)(host_id, 'apachectl configtest 2>&1 || httpd -t 2>&1');
        const isValid = result.stdout.includes('Syntax OK');
        let output = `=== Apache Config Test on '${host_id}' ===\n`;
        output += `Status: ${isValid ? 'VALID' : 'INVALID'}\n\n`;
        output += result.stdout;
        if (result.stderr)
            output += '\n' + result.stderr;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=apache.js.map
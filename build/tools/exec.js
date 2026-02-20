"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerExecTool = registerExecTool;
const zod_1 = require("zod");
const executor_js_1 = require("../ssh/executor.js");
function registerExecTool(server) {
    server.tool('exec_command', 'Execute an arbitrary shell command on a remote host via SSH. Use this for commands not covered by the specialized DevOps tools.', {
        host_id: zod_1.z.string().describe('Target host identifier'),
        command: zod_1.z.string().describe('Shell command to execute'),
    }, async ({ host_id, command }) => {
        const result = await (0, executor_js_1.execOnHost)(host_id, command);
        let output = '';
        if (result.stdout)
            output += result.stdout;
        if (result.stderr)
            output += (output ? '\n\n--- stderr ---\n' : '') + result.stderr;
        if (!output)
            output = '(no output)';
        output += `\n\n[exit code: ${result.code}]`;
        return {
            content: [{ type: 'text', text: output }],
        };
    });
}
//# sourceMappingURL=exec.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.execOnHost = execOnHost;
exports.execCommand = execCommand;
const connection_js_1 = require("./connection.js");
const config_js_1 = require("../config.js");
const DEFAULT_TIMEOUT = 60_000;
async function execOnHost(hostId, command, timeoutMs = DEFAULT_TIMEOUT) {
    const host = await (0, config_js_1.getHost)(hostId);
    const client = await (0, connection_js_1.getConnection)(host);
    return execCommand(client, command, timeoutMs);
}
async function execCommand(client, command, timeoutMs = DEFAULT_TIMEOUT) {
    return new Promise((resolve, reject) => {
        let resolved = false;
        const timer = setTimeout(() => {
            if (!resolved) {
                resolved = true;
                reject(new Error(`Command timed out after ${timeoutMs}ms: ${command.slice(0, 100)}`));
            }
        }, timeoutMs);
        client.exec(command, (err, stream) => {
            if (err) {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    reject(new Error(`SSH exec error: ${err.message}`));
                }
                return;
            }
            let stdout = '';
            let stderr = '';
            stream.on('data', (data) => {
                stdout += data.toString();
            });
            stream.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            stream.on('close', (code) => {
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    resolve({ stdout: stdout.trimEnd(), stderr: stderr.trimEnd(), code: code ?? 0 });
                }
            });
        });
    });
}
//# sourceMappingURL=executor.js.map
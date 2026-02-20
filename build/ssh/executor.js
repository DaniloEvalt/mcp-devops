import { getConnection } from './connection.js';
import { getHost } from '../config.js';
import { isCommandBlocked } from '../command-filter.js';
import { logAudit } from '../audit.js';
import { getUserContext } from './user-context.js';
const DEFAULT_TIMEOUT = 60_000;
export async function execOnHost(hostId, command, timeoutMs = DEFAULT_TIMEOUT, toolName = 'exec_command') {
    const userCtx = getUserContext();
    const filterResult = isCommandBlocked(command);
    if (filterResult.blocked) {
        logAudit({
            userId: userCtx?.userId || 'unknown',
            userName: userCtx?.userName || 'unknown',
            toolName,
            hostId,
            command,
            result: 'blocked',
            blocked: true,
        });
        throw new Error(`Command blocked by security policy: ${filterResult.rule}. ` +
            `Pattern: "${filterResult.pattern}". Contact your administrator to modify this rule.`);
    }
    const host = await getHost(hostId);
    const client = await getConnection(host);
    let execResult;
    let resultStatus = 'success';
    try {
        execResult = await execCommand(client, command, timeoutMs);
        if (execResult.code !== 0)
            resultStatus = 'error';
    }
    catch (err) {
        logAudit({
            userId: userCtx?.userId || 'unknown',
            userName: userCtx?.userName || 'unknown',
            toolName,
            hostId,
            command,
            result: 'error',
        });
        throw err;
    }
    logAudit({
        userId: userCtx?.userId || 'unknown',
        userName: userCtx?.userName || 'unknown',
        toolName,
        hostId,
        command,
        result: resultStatus,
    });
    return execResult;
}
export async function execCommand(client, command, timeoutMs = DEFAULT_TIMEOUT) {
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
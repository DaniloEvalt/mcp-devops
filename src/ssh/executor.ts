import type { Client, ClientChannel } from 'ssh2';
import { getConnection } from './connection.js';
import { getHost } from '../config.js';
import { isCommandBlocked } from '../command-filter.js';
import { logAudit } from '../audit.js';
import { getUserContext } from './user-context.js';

const DEFAULT_TIMEOUT = 60_000;

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

export async function execOnHost(
  hostId: string,
  command: string,
  timeoutMs: number = DEFAULT_TIMEOUT,
  toolName: string = 'exec_command',
): Promise<ExecResult> {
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

    throw new Error(
      `Command blocked by security policy: ${filterResult.rule}. ` +
      `Pattern: "${filterResult.pattern}". Contact your administrator to modify this rule.`
    );
  }

  const host = await getHost(hostId);
  const client = await getConnection(host);

  let execResult: ExecResult;
  let resultStatus: 'success' | 'error' = 'success';

  try {
    execResult = await execCommand(client, command, timeoutMs);
    if (execResult.code !== 0) resultStatus = 'error';
  } catch (err) {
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

export async function execCommand(client: Client, command: string, timeoutMs: number = DEFAULT_TIMEOUT): Promise<ExecResult> {
  return new Promise<ExecResult>((resolve, reject) => {
    let resolved = false;

    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error(`Command timed out after ${timeoutMs}ms: ${command.slice(0, 100)}`));
      }
    }, timeoutMs);

    client.exec(command, (err: Error | undefined, stream: ClientChannel) => {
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

      stream.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      stream.stderr.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      stream.on('close', (code: number) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timer);
          resolve({ stdout: stdout.trimEnd(), stderr: stderr.trimEnd(), code: code ?? 0 });
        }
      });
    });
  });
}

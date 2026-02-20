import type { Client, ClientChannel } from 'ssh2';
import { getConnection } from './connection.js';
import { getHost } from '../config.js';
import type { HostConfig } from '../config.js';

const DEFAULT_TIMEOUT = 60_000;

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

export async function execOnHost(hostId: string, command: string, timeoutMs: number = DEFAULT_TIMEOUT): Promise<ExecResult> {
  const host = await getHost(hostId);
  const client = await getConnection(host);
  return execCommand(client, command, timeoutMs);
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

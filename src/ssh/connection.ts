import { Client } from 'ssh2';
import type { HostConfig } from '../config.js';

const CONNECTION_TIMEOUT = 30_000;
const IDLE_TIMEOUT = 10 * 60_000;

interface PoolEntry {
  client: Client;
  lastUsed: number;
  idleTimer: NodeJS.Timeout;
}

const pool = new Map<string, PoolEntry>();

function getGlobalSshUser(): string {
  return process.env.SSH_USER || 'root';
}

function getGlobalSshKey(): string | undefined {
  const raw = process.env.SSH_PRIVATE_KEY;
  if (!raw) return undefined;
  return raw.replace(/\\n/g, '\n').trim();
}

function resetIdleTimer(hostId: string, entry: PoolEntry): void {
  clearTimeout(entry.idleTimer);
  entry.idleTimer = setTimeout(() => {
    closeConnection(hostId);
  }, IDLE_TIMEOUT);
  entry.lastUsed = Date.now();
}

export async function getConnection(host: HostConfig): Promise<Client> {
  const existing = pool.get(host.id);
  if (existing) {
    const sock = (existing.client as any)._sock;
    if (sock && !sock.destroyed) {
      resetIdleTimer(host.id, existing);
      return existing.client;
    }
    pool.delete(host.id);
  }

  const client = new Client();

  const privateKey = getGlobalSshKey();
  if (!privateKey) {
    throw new Error(
      'SSH_PRIVATE_KEY environment variable is not set. Cannot connect to remote hosts.'
    );
  }

  const connectOptions: any = {
    host: host.host,
    port: host.port || 22,
    username: getGlobalSshUser(),
    privateKey,
    readyTimeout: CONNECTION_TIMEOUT,
  };

  return new Promise<Client>((resolve, reject) => {
    const timeout = setTimeout(() => {
      client.end();
      reject(new Error(`SSH connection to '${host.id}' (${host.host}) timed out after ${CONNECTION_TIMEOUT}ms`));
    }, CONNECTION_TIMEOUT);

    client.on('ready', () => {
      clearTimeout(timeout);
      const idleTimer = setTimeout(() => closeConnection(host.id), IDLE_TIMEOUT);
      pool.set(host.id, { client, lastUsed: Date.now(), idleTimer });
      resolve(client);
    });

    client.on('error', (err: Error) => {
      clearTimeout(timeout);
      pool.delete(host.id);
      reject(new Error(`SSH connection error for '${host.id}': ${err.message}`));
    });

    client.on('end', () => {
      const entry = pool.get(host.id);
      if (entry) {
        clearTimeout(entry.idleTimer);
        pool.delete(host.id);
      }
    });

    client.on('close', () => {
      const entry = pool.get(host.id);
      if (entry) {
        clearTimeout(entry.idleTimer);
        pool.delete(host.id);
      }
    });

    client.connect(connectOptions);
  });
}

export function closeConnection(hostId: string): void {
  const entry = pool.get(hostId);
  if (entry) {
    clearTimeout(entry.idleTimer);
    try { entry.client.end(); } catch { /* ignore */ }
    pool.delete(hostId);
  }
}

export function closeAllConnections(): void {
  for (const [hostId] of pool) {
    closeConnection(hostId);
  }
}

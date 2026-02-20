import { Client } from 'ssh2';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import type { HostConfig } from '../config.js';

const CONNECTION_TIMEOUT = 30_000;
const IDLE_TIMEOUT = 10 * 60_000; // 10 minutes

interface PoolEntry {
  client: Client;
  lastUsed: number;
  idleTimer: NodeJS.Timeout;
}

const pool = new Map<string, PoolEntry>();

function expandTilde(p: string): string {
  if (p.startsWith('~')) {
    return path.join(os.homedir(), p.slice(1));
  }
  return p;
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

  const connectOptions: any = {
    host: host.host,
    port: host.port || 22,
    username: host.username,
    readyTimeout: CONNECTION_TIMEOUT,
  };

  if (host.password) {
    connectOptions.password = host.password;
  } else if (host.keyPath) {
    const keyFile = expandTilde(host.keyPath);
    connectOptions.privateKey = await fs.readFile(keyFile, 'utf-8');
  } else if (process.env.SSH_AUTH_SOCK) {
    connectOptions.agent = process.env.SSH_AUTH_SOCK;
  }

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

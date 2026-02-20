import { Client } from 'ssh2';
const CONNECTION_TIMEOUT = 30_000;
const IDLE_TIMEOUT = 10 * 60_000;
const pool = new Map();
function getGlobalSshUser() {
    return process.env.SSH_USER || 'root';
}
function getGlobalSshKey() {
    return process.env.SSH_PRIVATE_KEY;
}
function resetIdleTimer(hostId, entry) {
    clearTimeout(entry.idleTimer);
    entry.idleTimer = setTimeout(() => {
        closeConnection(hostId);
    }, IDLE_TIMEOUT);
    entry.lastUsed = Date.now();
}
export async function getConnection(host) {
    const existing = pool.get(host.id);
    if (existing) {
        const sock = existing.client._sock;
        if (sock && !sock.destroyed) {
            resetIdleTimer(host.id, existing);
            return existing.client;
        }
        pool.delete(host.id);
    }
    const client = new Client();
    const privateKey = getGlobalSshKey();
    if (!privateKey) {
        throw new Error('SSH_PRIVATE_KEY environment variable is not set. Cannot connect to remote hosts.');
    }
    const connectOptions = {
        host: host.host,
        port: host.port || 22,
        username: getGlobalSshUser(),
        privateKey,
        readyTimeout: CONNECTION_TIMEOUT,
    };
    return new Promise((resolve, reject) => {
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
        client.on('error', (err) => {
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
export function closeConnection(hostId) {
    const entry = pool.get(hostId);
    if (entry) {
        clearTimeout(entry.idleTimer);
        try {
            entry.client.end();
        }
        catch { /* ignore */ }
        pool.delete(hostId);
    }
}
export function closeAllConnections() {
    for (const [hostId] of pool) {
        closeConnection(hostId);
    }
}
//# sourceMappingURL=connection.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConnection = getConnection;
exports.closeConnection = closeConnection;
exports.closeAllConnections = closeAllConnections;
const ssh2_1 = require("ssh2");
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const CONNECTION_TIMEOUT = 30_000;
const IDLE_TIMEOUT = 10 * 60_000; // 10 minutes
const pool = new Map();
function expandTilde(p) {
    if (p.startsWith('~')) {
        return path_1.default.join(os_1.default.homedir(), p.slice(1));
    }
    return p;
}
function resetIdleTimer(hostId, entry) {
    clearTimeout(entry.idleTimer);
    entry.idleTimer = setTimeout(() => {
        closeConnection(hostId);
    }, IDLE_TIMEOUT);
    entry.lastUsed = Date.now();
}
async function getConnection(host) {
    const existing = pool.get(host.id);
    if (existing) {
        const sock = existing.client._sock;
        if (sock && !sock.destroyed) {
            resetIdleTimer(host.id, existing);
            return existing.client;
        }
        pool.delete(host.id);
    }
    const client = new ssh2_1.Client();
    const connectOptions = {
        host: host.host,
        port: host.port || 22,
        username: host.username,
        readyTimeout: CONNECTION_TIMEOUT,
    };
    if (host.password) {
        connectOptions.password = host.password;
    }
    else if (host.keyPath) {
        const keyFile = expandTilde(host.keyPath);
        connectOptions.privateKey = await fs_1.promises.readFile(keyFile, 'utf-8');
    }
    else if (process.env.SSH_AUTH_SOCK) {
        connectOptions.agent = process.env.SSH_AUTH_SOCK;
    }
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
function closeConnection(hostId) {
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
function closeAllConnections() {
    for (const [hostId] of pool) {
        closeConnection(hostId);
    }
}
//# sourceMappingURL=connection.js.map
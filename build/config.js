import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
const CONFIG_DIR = path.join(os.homedir(), '.mcp-devops');
const HOSTS_FILE = path.join(CONFIG_DIR, 'hosts.json');
async function ensureConfigDir() {
    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    }
    catch (err) {
        if (err.code !== 'EEXIST')
            throw err;
    }
}
async function readHostsFile() {
    try {
        const data = await fs.readFile(HOSTS_FILE, 'utf-8');
        return JSON.parse(data);
    }
    catch (err) {
        if (err.code === 'ENOENT') {
            return { hosts: [] };
        }
        throw new Error(`Failed to read hosts file: ${err.message}`);
    }
}
async function writeHostsFile(data) {
    await ensureConfigDir();
    await fs.writeFile(HOSTS_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
}
export async function listHosts() {
    const data = await readHostsFile();
    return data.hosts;
}
export async function getHost(hostId) {
    const data = await readHostsFile();
    const host = data.hosts.find(h => h.id === hostId);
    if (!host) {
        throw new Error(`Host '${hostId}' not found. Use list_hosts to see available hosts.`);
    }
    return host;
}
export async function addHost(host) {
    const data = await readHostsFile();
    const existing = data.hosts.find(h => h.id === host.id);
    if (existing) {
        throw new Error(`Host '${host.id}' already exists. Remove it first or use a different id.`);
    }
    data.hosts.push(host);
    await writeHostsFile(data);
}
export async function removeHost(hostId) {
    const data = await readHostsFile();
    const index = data.hosts.findIndex(h => h.id === hostId);
    if (index === -1) {
        throw new Error(`Host '${hostId}' not found.`);
    }
    data.hosts.splice(index, 1);
    await writeHostsFile(data);
}
//# sourceMappingURL=config.js.map
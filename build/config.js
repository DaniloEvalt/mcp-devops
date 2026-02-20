"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listHosts = listHosts;
exports.getHost = getHost;
exports.addHost = addHost;
exports.removeHost = removeHost;
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const CONFIG_DIR = path_1.default.join(os_1.default.homedir(), '.mcp-devops');
const HOSTS_FILE = path_1.default.join(CONFIG_DIR, 'hosts.json');
async function ensureConfigDir() {
    try {
        await fs_1.promises.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    }
    catch (err) {
        if (err.code !== 'EEXIST')
            throw err;
    }
}
async function readHostsFile() {
    try {
        const data = await fs_1.promises.readFile(HOSTS_FILE, 'utf-8');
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
    await fs_1.promises.writeFile(HOSTS_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
}
async function listHosts() {
    const data = await readHostsFile();
    return data.hosts;
}
async function getHost(hostId) {
    const data = await readHostsFile();
    const host = data.hosts.find(h => h.id === hostId);
    if (!host) {
        throw new Error(`Host '${hostId}' not found. Use list_hosts to see available hosts.`);
    }
    return host;
}
async function addHost(host) {
    const data = await readHostsFile();
    const existing = data.hosts.find(h => h.id === host.id);
    if (existing) {
        throw new Error(`Host '${host.id}' already exists. Remove it first or use a different id.`);
    }
    data.hosts.push(host);
    await writeHostsFile(data);
}
async function removeHost(hostId) {
    const data = await readHostsFile();
    const index = data.hosts.findIndex(h => h.id === hostId);
    if (index === -1) {
        throw new Error(`Host '${hostId}' not found.`);
    }
    data.hosts.splice(index, 1);
    await writeHostsFile(data);
}
//# sourceMappingURL=config.js.map
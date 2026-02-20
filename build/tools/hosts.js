"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerHostTools = registerHostTools;
const zod_1 = require("zod");
const config_js_1 = require("../config.js");
function registerHostTools(server) {
    server.tool('list_hosts', 'List all registered SSH hosts in the inventory.', {}, async () => {
        const hosts = await (0, config_js_1.listHosts)();
        if (hosts.length === 0) {
            return {
                content: [{ type: 'text', text: 'No hosts registered. Use add_host to register a server.' }],
            };
        }
        const lines = hosts.map(h => {
            const auth = h.password ? 'password' : h.keyPath ? 'key' : 'agent';
            return `id=${h.id}  host=${h.host}:${h.port}  user=${h.username}  auth=${auth}`;
        });
        return {
            content: [{ type: 'text', text: lines.join('\n') }],
        };
    });
    server.tool('add_host', 'Register a new SSH host in the inventory for remote command execution.', {
        host_id: zod_1.z.string().describe('Unique identifier for this host (e.g. "web-prod", "db-staging")'),
        host: zod_1.z.string().describe('Hostname or IP address'),
        port: zod_1.z.number().default(22).describe('SSH port (default: 22)'),
        username: zod_1.z.string().describe('SSH username'),
        password: zod_1.z.string().optional().describe('SSH password (prefer keyPath for security)'),
        keyPath: zod_1.z.string().optional().describe('Path to private SSH key (supports ~ expansion)'),
    }, async ({ host_id, host, port, username, password, keyPath }) => {
        await (0, config_js_1.addHost)({ id: host_id, host, port, username, password, keyPath });
        return {
            content: [{ type: 'text', text: `Host '${host_id}' added successfully (${username}@${host}:${port}).` }],
        };
    });
    server.tool('remove_host', 'Remove an SSH host from the inventory.', {
        host_id: zod_1.z.string().describe('Identifier of the host to remove'),
    }, async ({ host_id }) => {
        await (0, config_js_1.removeHost)(host_id);
        return {
            content: [{ type: 'text', text: `Host '${host_id}' removed successfully.` }],
        };
    });
}
//# sourceMappingURL=hosts.js.map
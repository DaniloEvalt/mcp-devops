import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { listHosts, addHost, removeHost } from '../config.js';

export function registerHostTools(server: McpServer): void {
  server.tool(
    'list_hosts',
    'List all registered SSH hosts in the inventory.',
    {},
    async () => {
      const hosts = await listHosts();
      if (hosts.length === 0) {
        return {
          content: [{ type: 'text', text: 'No hosts registered. Use add_host to register a server.' }],
        };
      }

      const lines = hosts.map(h => `id=${h.id}  host=${h.host}:${h.port}`);

      return {
        content: [{ type: 'text', text: lines.join('\n') }],
      };
    },
  );

  server.tool(
    'add_host',
    'Register a new SSH host in the inventory for remote command execution. Authentication uses the global SSH key configured on the server.',
    {
      host_id: z.string().describe('Unique identifier for this host (e.g. "web-prod", "db-staging")'),
      host: z.string().describe('Hostname or IP address'),
      port: z.number().default(22).describe('SSH port (default: 22)'),
    },
    async ({ host_id, host, port }) => {
      await addHost({ id: host_id, host, port });
      return {
        content: [{ type: 'text', text: `Host '${host_id}' added successfully (${host}:${port}).` }],
      };
    },
  );

  server.tool(
    'remove_host',
    'Remove an SSH host from the inventory.',
    {
      host_id: z.string().describe('Identifier of the host to remove'),
    },
    async ({ host_id }) => {
      await removeHost(host_id);
      return {
        content: [{ type: 'text', text: `Host '${host_id}' removed successfully.` }],
      };
    },
  );
}

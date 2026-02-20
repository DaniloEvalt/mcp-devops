import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerNetworkTool(server: McpServer): void {
  server.tool(
    'check_port',
    'Check if a specific port is listening on a remote host. Returns process information bound to that port.',
    {
      host_id: z.string().describe('Target host identifier'),
      port: z.number().describe('Port number to check'),
    },
    async ({ host_id, port }) => {
      const cmd = [
        `echo "=== Port ${port} Status ==="`,
        `ss -tlnp | head -1`,
        `ss -tlnp | grep ':${port} ' || echo "Port ${port} is NOT listening"`,
      ].join(' && ');

      const result = await execOnHost(host_id, cmd, undefined, 'check_port');

      let output = `=== Port ${port} on '${host_id}' ===\n`;
      output += result.stdout;
      if (result.stderr) output += '\n' + result.stderr;

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerServiceTool(server: McpServer): void {
  server.tool(
    'check_service',
    'Check if a systemd service is running on a remote host. Returns the service status, active state, and recent log lines.',
    {
      host_id: z.string().describe('Target host identifier'),
      service_name: z.string().describe('Name of the systemd service (e.g. "nginx", "apache2", "mysql")'),
    },
    async ({ host_id, service_name }) => {
      const safeName = service_name.replace(/[^a-zA-Z0-9._@:-]/g, '');

      const cmd = [
        `echo "=== Service: ${safeName} ==="`,
        `systemctl is-active ${safeName} 2>/dev/null || true`,
        `echo "=== Status ==="`,
        `systemctl status ${safeName} --no-pager -l 2>&1 || true`,
      ].join(' && ');

      const result = await execOnHost(host_id, cmd, undefined, 'check_service');

      let output = `=== Service '${safeName}' on '${host_id}' ===\n`;
      output += result.stdout;
      if (result.stderr) output += '\n' + result.stderr;

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerNginxTool(server: McpServer): void {
  server.tool(
    'test_nginx_config',
    'Test NGINX configuration syntax on a remote host. Runs "nginx -t" and returns whether the configuration is valid.',
    {
      host_id: z.string().describe('Target host identifier'),
    },
    async ({ host_id }) => {
      const result = await execOnHost(host_id, 'nginx -t 2>&1', undefined, 'test_nginx_config');

      const isValid = result.stdout.includes('syntax is ok') && result.stdout.includes('test is successful');

      let output = `=== NGINX Config Test on '${host_id}' ===\n`;
      output += `Status: ${isValid ? 'VALID' : 'INVALID'}\n\n`;
      output += result.stdout;
      if (result.stderr) output += '\n' + result.stderr;

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

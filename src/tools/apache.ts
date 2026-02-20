import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerApacheTool(server: McpServer): void {
  server.tool(
    'test_apache_config',
    'Test Apache HTTP Server configuration syntax on a remote host. Runs "apachectl configtest" and returns whether the configuration is valid.',
    {
      host_id: z.string().describe('Target host identifier'),
    },
    async ({ host_id }) => {
      const result = await execOnHost(host_id, 'apachectl configtest 2>&1 || httpd -t 2>&1', undefined, 'test_apache_config');

      const isValid = result.stdout.includes('Syntax OK');

      let output = `=== Apache Config Test on '${host_id}' ===\n`;
      output += `Status: ${isValid ? 'VALID' : 'INVALID'}\n\n`;
      output += result.stdout;
      if (result.stderr) output += '\n' + result.stderr;

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

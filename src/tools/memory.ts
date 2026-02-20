import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerMemoryTool(server: McpServer): void {
  server.tool(
    'check_memory',
    'Check memory (RAM and swap) usage on a remote host. Returns total, used, free, and available memory.',
    {
      host_id: z.string().describe('Target host identifier'),
    },
    async ({ host_id }) => {
      const cmd = [
        'echo "=== Memory Usage ==="',
        'free -h',
        'echo "=== Top 5 Memory Processes ==="',
        'ps aux --sort=-%mem | head -6',
      ].join(' && ');

      const result = await execOnHost(host_id, cmd, undefined, 'check_memory');

      let output = `=== Memory Status on '${host_id}' ===\n`;
      if (result.code !== 0) {
        output += `Error: ${result.stderr || result.stdout}`;
      } else {
        output += result.stdout;
      }

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

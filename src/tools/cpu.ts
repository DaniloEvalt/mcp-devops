import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerCpuTool(server: McpServer): void {
  server.tool(
    'check_cpu',
    'Check CPU usage and load average on a remote host. Returns processor count, load averages, and top CPU-consuming processes.',
    {
      host_id: z.string().describe('Target host identifier'),
    },
    async ({ host_id }) => {
      const cmd = [
        'echo "=== CPU Info ==="',
        'nproc',
        'echo "=== Load Average ==="',
        'cat /proc/loadavg',
        'echo "=== Uptime ==="',
        'uptime',
        'echo "=== Top 5 CPU Processes ==="',
        'ps aux --sort=-%cpu | head -6',
      ].join(' && ');

      const result = await execOnHost(host_id, cmd, undefined, 'check_cpu');

      let output = `=== CPU Status on '${host_id}' ===\n`;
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

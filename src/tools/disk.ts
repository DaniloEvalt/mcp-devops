import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerDiskTool(server: McpServer): void {
  server.tool(
    'check_disk',
    'Check disk usage on a remote host. Returns filesystem usage including size, used, available, and percentage.',
    {
      host_id: z.string().describe('Target host identifier'),
      path: z.string().default('/').describe('Filesystem path to check (default: /)'),
    },
    async ({ host_id, path: fsPath }) => {
      const result = await execOnHost(host_id, `df -h ${fsPath} && echo "---INODES---" && df -ih ${fsPath}`, undefined, 'check_disk');

      let output = `=== Disk Usage on '${host_id}' (${fsPath}) ===\n`;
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

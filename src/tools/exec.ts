import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { execOnHost } from '../ssh/executor.js';

export function registerExecTool(server: McpServer): void {
  server.tool(
    'exec_command',
    'Execute an arbitrary shell command on a remote host via SSH. Use this for commands not covered by the specialized DevOps tools.',
    {
      host_id: z.string().describe('Target host identifier'),
      command: z.string().describe('Shell command to execute'),
    },
    async ({ host_id, command }) => {
      const result = await execOnHost(host_id, command, undefined, 'exec_command');

      let output = '';
      if (result.stdout) output += result.stdout;
      if (result.stderr) output += (output ? '\n\n--- stderr ---\n' : '') + result.stderr;
      if (!output) output = '(no output)';

      output += `\n\n[exit code: ${result.code}]`;

      return {
        content: [{ type: 'text', text: output }],
      };
    },
  );
}

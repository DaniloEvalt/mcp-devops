import type { Client } from 'ssh2';
export interface ExecResult {
    stdout: string;
    stderr: string;
    code: number;
}
export declare function execOnHost(hostId: string, command: string, timeoutMs?: number, toolName?: string): Promise<ExecResult>;
export declare function execCommand(client: Client, command: string, timeoutMs?: number): Promise<ExecResult>;
//# sourceMappingURL=executor.d.ts.map
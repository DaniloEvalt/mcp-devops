import { Client } from 'ssh2';
import type { HostConfig } from '../config.js';
export declare function getConnection(host: HostConfig): Promise<Client>;
export declare function closeConnection(hostId: string): void;
export declare function closeAllConnections(): void;
//# sourceMappingURL=connection.d.ts.map
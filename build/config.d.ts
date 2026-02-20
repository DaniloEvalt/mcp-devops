export interface HostConfig {
    id: string;
    host: string;
    port: number;
    username: string;
    password?: string;
    keyPath?: string;
}
export declare function listHosts(): Promise<HostConfig[]>;
export declare function getHost(hostId: string): Promise<HostConfig>;
export declare function addHost(host: HostConfig): Promise<void>;
export declare function removeHost(hostId: string): Promise<void>;
//# sourceMappingURL=config.d.ts.map
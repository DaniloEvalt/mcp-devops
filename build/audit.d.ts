export interface AuditEntry {
    userId: string;
    userName: string;
    toolName: string;
    hostId?: string;
    command?: string;
    params?: Record<string, unknown>;
    result: 'success' | 'error' | 'blocked';
    blocked?: boolean;
}
export declare function logAudit(entry: AuditEntry): void;
export declare function purgeExpiredLogs(): number;
export declare function startAuditPurgeScheduler(): void;
export declare function stopAuditPurgeScheduler(): void;
//# sourceMappingURL=audit.d.ts.map
import { getDb } from './database.js';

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

export function logAudit(entry: AuditEntry): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO audit_logs (user_id, user_name, tool_name, host_id, command, params, result, blocked)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      entry.userId,
      entry.userName,
      entry.toolName,
      entry.hostId || null,
      entry.command || null,
      entry.params ? JSON.stringify(entry.params) : null,
      entry.result,
      entry.blocked ? 1 : 0,
    );
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

const RETENTION_DAYS = 120;
const PURGE_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours

export function purgeExpiredLogs(): number {
  try {
    const db = getDb();
    const result = db.prepare(
      `DELETE FROM audit_logs WHERE created_at < datetime('now', '-${RETENTION_DAYS} days')`
    ).run();
    if (result.changes > 0) {
      console.log(`Purged ${result.changes} audit log(s) older than ${RETENTION_DAYS} days.`);
    }
    return result.changes;
  } catch (err) {
    console.error('Failed to purge expired audit logs:', err);
    return 0;
  }
}

let purgeTimer: NodeJS.Timeout | null = null;

export function startAuditPurgeScheduler(): void {
  purgeExpiredLogs();
  purgeTimer = setInterval(purgeExpiredLogs, PURGE_INTERVAL);
}

export function stopAuditPurgeScheduler(): void {
  if (purgeTimer) {
    clearInterval(purgeTimer);
    purgeTimer = null;
  }
}

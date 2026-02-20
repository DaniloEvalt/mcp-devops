import { getDb } from './database.js';
export function logAudit(entry) {
    try {
        const db = getDb();
        db.prepare(`
      INSERT INTO audit_logs (user_id, user_name, tool_name, host_id, command, params, result, blocked)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(entry.userId, entry.userName, entry.toolName, entry.hostId || null, entry.command || null, entry.params ? JSON.stringify(entry.params) : null, entry.result, entry.blocked ? 1 : 0);
    }
    catch (err) {
        console.error('Failed to write audit log:', err);
    }
}
const RETENTION_DAYS = 120;
const PURGE_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
export function purgeExpiredLogs() {
    try {
        const db = getDb();
        const result = db.prepare(`DELETE FROM audit_logs WHERE created_at < datetime('now', '-${RETENTION_DAYS} days')`).run();
        if (result.changes > 0) {
            console.log(`Purged ${result.changes} audit log(s) older than ${RETENTION_DAYS} days.`);
        }
        return result.changes;
    }
    catch (err) {
        console.error('Failed to purge expired audit logs:', err);
        return 0;
    }
}
let purgeTimer = null;
export function startAuditPurgeScheduler() {
    purgeExpiredLogs();
    purgeTimer = setInterval(purgeExpiredLogs, PURGE_INTERVAL);
}
export function stopAuditPurgeScheduler() {
    if (purgeTimer) {
        clearInterval(purgeTimer);
        purgeTimer = null;
    }
}
//# sourceMappingURL=audit.js.map
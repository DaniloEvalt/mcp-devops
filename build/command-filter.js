import { getDb } from './database.js';
let cachedRules = [];
let lastRefresh = 0;
const CACHE_TTL = 30_000; // 30 seconds
function refreshCache() {
    const now = Date.now();
    if (now - lastRefresh < CACHE_TTL && cachedRules.length > 0)
        return;
    try {
        const db = getDb();
        cachedRules = db.prepare('SELECT id, pattern, description, match_type, active FROM blocked_commands WHERE active = 1').all();
        lastRefresh = now;
    }
    catch {
        // If DB not ready yet, keep old cache
    }
}
export function isCommandBlocked(command) {
    refreshCache();
    const normalized = command.toLowerCase().trim();
    for (const rule of cachedRules) {
        const pattern = rule.pattern.toLowerCase();
        let matches = false;
        switch (rule.match_type) {
            case 'contains':
                matches = normalized.includes(pattern);
                break;
            case 'startswith':
                matches = normalized.startsWith(pattern);
                break;
            case 'regex':
                try {
                    matches = new RegExp(pattern, 'i').test(normalized);
                }
                catch {
                    matches = normalized.includes(pattern);
                }
                break;
            default:
                matches = normalized.includes(pattern);
        }
        if (matches) {
            return {
                blocked: true,
                rule: rule.description || `Matched rule #${rule.id}`,
                pattern: rule.pattern,
            };
        }
    }
    return { blocked: false };
}
export function invalidateFilterCache() {
    lastRefresh = 0;
    cachedRules = [];
}
//# sourceMappingURL=command-filter.js.map
import { getDb } from './database.js';

interface BlockedRule {
  id: number;
  pattern: string;
  description: string;
  match_type: string;
  active: number;
}

interface FilterResult {
  blocked: boolean;
  rule?: string;
  pattern?: string;
}

let cachedRules: BlockedRule[] = [];
let lastRefresh = 0;
const CACHE_TTL = 30_000; // 30 seconds

function refreshCache(): void {
  const now = Date.now();
  if (now - lastRefresh < CACHE_TTL && cachedRules.length > 0) return;

  try {
    const db = getDb();
    cachedRules = db.prepare(
      'SELECT id, pattern, description, match_type, active FROM blocked_commands WHERE active = 1'
    ).all() as BlockedRule[];
    lastRefresh = now;
  } catch {
    // If DB not ready yet, keep old cache
  }
}

export function isCommandBlocked(command: string): FilterResult {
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
        } catch {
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

export function invalidateFilterCache(): void {
  lastRefresh = 0;
  cachedRules = [];
}

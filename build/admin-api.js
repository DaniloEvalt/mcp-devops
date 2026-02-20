import { Router } from 'express';
import { randomUUID, randomBytes } from 'node:crypto';
import { getDb } from './database.js';
import { adminAuthMiddleware } from './auth.js';
import { invalidateFilterCache } from './command-filter.js';
import { listHosts } from './config.js';
export function createAdminRouter() {
    const router = Router();
    router.use(adminAuthMiddleware);
    // --- Auth validation ---
    router.post('/auth/validate', (_req, res) => {
        res.json({ valid: true });
    });
    // --- Users CRUD ---
    router.get('/users', (_req, res) => {
        const db = getDb();
        const users = db.prepare('SELECT id, name, token, active, created_at, updated_at FROM users ORDER BY created_at DESC').all();
        res.json(users);
    });
    router.post('/users', (req, res) => {
        const { name } = req.body;
        if (!name || typeof name !== 'string' || name.trim().length === 0) {
            res.status(400).json({ error: 'Name is required' });
            return;
        }
        const db = getDb();
        const id = randomUUID();
        const token = `mcp_${randomBytes(32).toString('hex')}`;
        db.prepare('INSERT INTO users (id, name, token) VALUES (?, ?, ?)').run(id, name.trim(), token);
        const user = db.prepare('SELECT id, name, token, active, created_at, updated_at FROM users WHERE id = ?').get(id);
        res.status(201).json(user);
    });
    router.put('/users/:id', (req, res) => {
        const { id } = req.params;
        const { name, active } = req.body;
        const db = getDb();
        const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
        if (!existing) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const updates = [];
        const params = [];
        if (name !== undefined) {
            updates.push('name = ?');
            params.push(name);
        }
        if (active !== undefined) {
            updates.push('active = ?');
            params.push(active ? 1 : 0);
        }
        if (updates.length === 0) {
            res.status(400).json({ error: 'Nothing to update' });
            return;
        }
        updates.push("updated_at = datetime('now')");
        params.push(id);
        db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        const user = db.prepare('SELECT id, name, token, active, created_at, updated_at FROM users WHERE id = ?').get(id);
        res.json(user);
    });
    router.delete('/users/:id', (req, res) => {
        const { id } = req.params;
        const db = getDb();
        const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
        if (result.changes === 0) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ success: true });
    });
    router.post('/users/:id/regenerate-token', (req, res) => {
        const { id } = req.params;
        const db = getDb();
        const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
        if (!existing) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const newToken = `mcp_${randomBytes(32).toString('hex')}`;
        db.prepare("UPDATE users SET token = ?, updated_at = datetime('now') WHERE id = ?").run(newToken, id);
        const user = db.prepare('SELECT id, name, token, active, created_at, updated_at FROM users WHERE id = ?').get(id);
        res.json(user);
    });
    // --- Audit Logs ---
    router.get('/audit', async (req, res) => {
        const db = getDb();
        const { user_id, user_name, host_id, host, tool_name, date_from, date_to, blocked, page = '1', limit = '50' } = req.query;
        let sql = 'SELECT * FROM audit_logs WHERE 1=1';
        const params = [];
        if (user_id) {
            sql += ' AND user_id = ?';
            params.push(user_id);
        }
        if (user_name && typeof user_name === 'string') {
            sql += ' AND user_name LIKE ?';
            params.push(`%${user_name}%`);
        }
        if (host_id) {
            sql += ' AND host_id = ?';
            params.push(host_id);
        }
        if (host && typeof host === 'string') {
            try {
                const hosts = await listHosts();
                const matchingIds = hosts.filter((h) => h.host.toLowerCase().includes(host.toLowerCase()) || h.id.toLowerCase().includes(host.toLowerCase())).map((h) => h.id);
                if (matchingIds.length > 0) {
                    sql += ` AND host_id IN (${matchingIds.map(() => '?').join(',')})`;
                    params.push(...matchingIds);
                }
            }
            catch { /* ignore */ }
        }
        if (tool_name) {
            sql += ' AND tool_name = ?';
            params.push(tool_name);
        }
        if (date_from) {
            sql += ' AND created_at >= ?';
            params.push(date_from);
        }
        if (date_to) {
            sql += ' AND created_at <= ?';
            params.push(date_to);
        }
        if (blocked !== undefined) {
            sql += ' AND blocked = ?';
            params.push(blocked === 'true' ? 1 : 0);
        }
        const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
        const total = db.prepare(countSql).get(...params).total;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
        const offset = (pageNum - 1) * limitNum;
        sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limitNum, offset);
        const logs = db.prepare(sql).all(...params);
        res.json({
            data: logs,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum),
            },
        });
    });
    // --- Blocked Commands CRUD ---
    router.get('/rules', (_req, res) => {
        const db = getDb();
        const rules = db.prepare('SELECT * FROM blocked_commands ORDER BY created_at DESC').all();
        res.json(rules);
    });
    router.post('/rules', (req, res) => {
        const { pattern, description, match_type = 'contains', active = true } = req.body;
        if (!pattern || typeof pattern !== 'string') {
            res.status(400).json({ error: 'Pattern is required' });
            return;
        }
        const validTypes = ['contains', 'regex', 'startswith'];
        if (!validTypes.includes(match_type)) {
            res.status(400).json({ error: `match_type must be one of: ${validTypes.join(', ')}` });
            return;
        }
        const db = getDb();
        const result = db.prepare('INSERT INTO blocked_commands (pattern, description, match_type, active) VALUES (?, ?, ?, ?)').run(pattern, description || null, match_type, active ? 1 : 0);
        invalidateFilterCache();
        const rule = db.prepare('SELECT * FROM blocked_commands WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(rule);
    });
    router.put('/rules/:id', (req, res) => {
        const { id } = req.params;
        const { pattern, description, match_type, active } = req.body;
        const db = getDb();
        const existing = db.prepare('SELECT id FROM blocked_commands WHERE id = ?').get(id);
        if (!existing) {
            res.status(404).json({ error: 'Rule not found' });
            return;
        }
        const updates = [];
        const params = [];
        if (pattern !== undefined) {
            updates.push('pattern = ?');
            params.push(pattern);
        }
        if (description !== undefined) {
            updates.push('description = ?');
            params.push(description);
        }
        if (match_type !== undefined) {
            updates.push('match_type = ?');
            params.push(match_type);
        }
        if (active !== undefined) {
            updates.push('active = ?');
            params.push(active ? 1 : 0);
        }
        if (updates.length === 0) {
            res.status(400).json({ error: 'Nothing to update' });
            return;
        }
        params.push(id);
        db.prepare(`UPDATE blocked_commands SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        invalidateFilterCache();
        const rule = db.prepare('SELECT * FROM blocked_commands WHERE id = ?').get(id);
        res.json(rule);
    });
    router.delete('/rules/:id', (req, res) => {
        const { id } = req.params;
        const db = getDb();
        const result = db.prepare('DELETE FROM blocked_commands WHERE id = ?').run(id);
        if (result.changes === 0) {
            res.status(404).json({ error: 'Rule not found' });
            return;
        }
        invalidateFilterCache();
        res.json({ success: true });
    });
    // --- Hosts ---
    router.get('/hosts', async (_req, res) => {
        try {
            const hosts = await listHosts();
            res.json(hosts);
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    // --- Stats ---
    router.get('/stats', async (_req, res) => {
        try {
            const db = getDb();
            const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users WHERE active = 1').get().c;
            const totalHosts = (await listHosts()).length;
            const totalRules = db.prepare('SELECT COUNT(*) as c FROM blocked_commands WHERE active = 1').get().c;
            const totalExecs = db.prepare('SELECT COUNT(*) as c FROM audit_logs').get().c;
            const blockedExecs = db.prepare('SELECT COUNT(*) as c FROM audit_logs WHERE blocked = 1').get().c;
            const recentLogs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10').all();
            const execsByDay = db.prepare(`
        SELECT date(created_at) as day, COUNT(*) as count
        FROM audit_logs
        WHERE created_at >= datetime('now', '-30 days')
        GROUP BY date(created_at)
        ORDER BY day DESC
      `).all();
            res.json({
                totalUsers,
                totalHosts,
                totalRules,
                totalExecs,
                blockedExecs,
                recentLogs,
                execsByDay,
            });
        }
        catch (err) {
            res.status(500).json({ error: err.message });
        }
    });
    return router;
}
//# sourceMappingURL=admin-api.js.map
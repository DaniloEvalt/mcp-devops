import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import { promises as fs } from 'fs';
const CONFIG_DIR = path.join(os.homedir(), '.mcp-devops');
const DB_PATH = path.join(CONFIG_DIR, 'mcp-devops.db');
let db = null;
async function ensureConfigDir() {
    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    }
    catch (err) {
        if (err.code !== 'EEXIST')
            throw err;
    }
}
export function getDb() {
    if (db)
        return db;
    throw new Error('Database not initialized. Call initDatabase() first.');
}
export async function initDatabase() {
    if (db)
        return db;
    await ensureConfigDir();
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      tool_name TEXT NOT NULL,
      host_id TEXT,
      command TEXT,
      params TEXT,
      result TEXT,
      blocked INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_audit_user_id ON audit_logs(user_id);

    CREATE TABLE IF NOT EXISTS blocked_commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pattern TEXT NOT NULL,
      description TEXT,
      match_type TEXT DEFAULT 'contains',
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
    seedBlockedCommands(db);
    return db;
}
function seedBlockedCommands(database) {
    const count = database.prepare('SELECT COUNT(*) as c FROM blocked_commands').get();
    if (count.c > 0)
        return;
    const rules = [
        { pattern: 'apt remove.*mysql', description: 'Impedir desinstalar MySQL via apt', match_type: 'regex' },
        { pattern: 'apt purge.*mysql', description: 'Impedir purgar MySQL via apt', match_type: 'regex' },
        { pattern: 'apt-get remove.*mysql', description: 'Impedir desinstalar MySQL via apt-get', match_type: 'regex' },
        { pattern: 'apt-get purge.*mysql', description: 'Impedir purgar MySQL via apt-get', match_type: 'regex' },
        { pattern: 'apt remove.*postgresql', description: 'Impedir desinstalar PostgreSQL via apt', match_type: 'regex' },
        { pattern: 'apt purge.*postgresql', description: 'Impedir purgar PostgreSQL via apt', match_type: 'regex' },
        { pattern: 'apt-get remove.*postgresql', description: 'Impedir desinstalar PostgreSQL via apt-get', match_type: 'regex' },
        { pattern: 'apt-get purge.*postgresql', description: 'Impedir purgar PostgreSQL via apt-get', match_type: 'regex' },
        { pattern: 'apt remove.*nginx', description: 'Impedir desinstalar Nginx via apt', match_type: 'regex' },
        { pattern: 'apt purge.*nginx', description: 'Impedir purgar Nginx via apt', match_type: 'regex' },
        { pattern: 'apt-get remove.*nginx', description: 'Impedir desinstalar Nginx via apt-get', match_type: 'regex' },
        { pattern: 'apt-get purge.*nginx', description: 'Impedir purgar Nginx via apt-get', match_type: 'regex' },
        { pattern: 'apt remove.*apache2', description: 'Impedir desinstalar Apache via apt', match_type: 'regex' },
        { pattern: 'apt purge.*apache2', description: 'Impedir purgar Apache via apt', match_type: 'regex' },
        { pattern: 'apt-get remove.*apache2', description: 'Impedir desinstalar Apache via apt-get', match_type: 'regex' },
        { pattern: 'apt-get purge.*apache2', description: 'Impedir purgar Apache via apt-get', match_type: 'regex' },
        { pattern: 'apt remove.*docker', description: 'Impedir desinstalar Docker via apt', match_type: 'regex' },
        { pattern: 'apt purge.*docker', description: 'Impedir purgar Docker via apt', match_type: 'regex' },
        { pattern: 'apt-get remove.*docker', description: 'Impedir desinstalar Docker via apt-get', match_type: 'regex' },
        { pattern: 'apt-get purge.*docker', description: 'Impedir purgar Docker via apt-get', match_type: 'regex' },
        { pattern: 'yum remove.*mysql', description: 'Impedir desinstalar MySQL via yum', match_type: 'regex' },
        { pattern: 'yum remove.*postgresql', description: 'Impedir desinstalar PostgreSQL via yum', match_type: 'regex' },
        { pattern: 'yum remove.*nginx', description: 'Impedir desinstalar Nginx via yum', match_type: 'regex' },
        { pattern: 'yum remove.*httpd', description: 'Impedir desinstalar Apache via yum', match_type: 'regex' },
        { pattern: 'yum remove.*docker', description: 'Impedir desinstalar Docker via yum', match_type: 'regex' },
        { pattern: 'dnf remove.*mysql', description: 'Impedir desinstalar MySQL via dnf', match_type: 'regex' },
        { pattern: 'dnf remove.*postgresql', description: 'Impedir desinstalar PostgreSQL via dnf', match_type: 'regex' },
        { pattern: 'dnf remove.*nginx', description: 'Impedir desinstalar Nginx via dnf', match_type: 'regex' },
        { pattern: 'dnf remove.*httpd', description: 'Impedir desinstalar Apache via dnf', match_type: 'regex' },
        { pattern: 'dnf remove.*docker', description: 'Impedir desinstalar Docker via dnf', match_type: 'regex' },
        { pattern: 'systemctl disable mysql', description: 'Impedir desabilitar MySQL', match_type: 'contains' },
        { pattern: 'systemctl disable postgresql', description: 'Impedir desabilitar PostgreSQL', match_type: 'contains' },
        { pattern: 'systemctl disable nginx', description: 'Impedir desabilitar Nginx', match_type: 'contains' },
        { pattern: 'systemctl disable apache2', description: 'Impedir desabilitar Apache', match_type: 'contains' },
        { pattern: 'systemctl disable httpd', description: 'Impedir desabilitar Apache (RHEL)', match_type: 'contains' },
        { pattern: 'systemctl disable docker', description: 'Impedir desabilitar Docker', match_type: 'contains' },
        { pattern: 'rm -rf /', description: 'Impedir rm -rf na raiz', match_type: 'contains' },
        { pattern: 'rm -rf /*', description: 'Impedir rm -rf na raiz com wildcard', match_type: 'contains' },
        { pattern: 'mkfs\\.', description: 'Impedir formatacao de disco', match_type: 'regex' },
        { pattern: 'dd if=.* of=/dev/', description: 'Impedir escrita direta em dispositivos', match_type: 'regex' },
        { pattern: '> /dev/sda', description: 'Impedir escrita direta em disco', match_type: 'contains' },
        { pattern: 'chmod -R 777 /', description: 'Impedir chmod 777 recursivo na raiz', match_type: 'contains' },
    ];
    const insert = database.prepare('INSERT INTO blocked_commands (pattern, description, match_type) VALUES (?, ?, ?)');
    const tx = database.transaction(() => {
        for (const rule of rules) {
            insert.run(rule.pattern, rule.description, rule.match_type);
        }
    });
    tx();
}
export function closeDatabase() {
    if (db) {
        db.close();
        db = null;
    }
}
//# sourceMappingURL=database.js.map
import type { Request, Response, NextFunction } from 'express';
import { getDb } from './database.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  token: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export function mcpAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Unauthorized: Missing or invalid Bearer token' },
      id: null,
    });
    return;
  }

  const token = authHeader.slice(7);
  const db = getDb();
  const user = db.prepare(
    'SELECT id, name, token FROM users WHERE token = ? AND active = 1'
  ).get(token) as AuthenticatedUser | undefined;

  if (!user) {
    res.status(401).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Unauthorized: Invalid or inactive token' },
      id: null,
    });
    return;
  }

  req.user = user;
  next();
}

export function adminAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) {
    res.status(503).json({ error: 'Admin panel not configured. Set ADMIN_TOKEN environment variable.' });
    return;
  }

  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing or invalid Bearer token' });
    return;
  }

  const token = authHeader.slice(7);
  if (token !== adminToken) {
    res.status(401).json({ error: 'Unauthorized: Invalid admin token' });
    return;
  }

  next();
}

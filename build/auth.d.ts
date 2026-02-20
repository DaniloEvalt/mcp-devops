import type { Request, Response, NextFunction } from 'express';
export interface AuthenticatedUser {
    id: string;
    name: string;
    token: string;
}
export interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}
export declare function mcpAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
export declare function adminAuthMiddleware(req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.d.ts.map
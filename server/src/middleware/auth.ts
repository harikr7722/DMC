import type { NextFunction, Request, Response } from 'express';
import { getUserById, verifyToken, type AuthUser } from '../services/authService.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      cartSessionId: string;
      currency: string;
    }
  }
}

export function attachContext(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifyToken(token);
    if (payload) {
      const user = getUserById(payload.sub);
      if (user) {
        req.user = user;
      }
    }
  }
  const sessionHeader = req.headers['x-cart-session'];
  req.cartSessionId =
    typeof sessionHeader === 'string' && sessionHeader.trim().length > 0
      ? sessionHeader.trim()
      : 'anon_default_session';

  const currHeader = req.headers['x-currency'];
  const currQuery = typeof req.query.currency === 'string' ? req.query.currency : undefined;
  req.currency = (typeof currHeader === 'string' ? currHeader : currQuery) ?? 'USD';
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

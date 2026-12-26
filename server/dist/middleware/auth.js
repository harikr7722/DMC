import { getUserById, verifyToken } from '../services/authService.js';
export function attachContext(req, _res, next) {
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
export function requireAuth(req, res, next) {
    if (!req.user) {
        res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
        return;
    }
    next();
}
export function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        res.status(403).json({ error: 'Administrator privileges required.' });
        return;
    }
    next();
}
export function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=auth.js.map
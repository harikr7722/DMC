import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, requireAuth } from '../middleware/auth.js';
import { createPasswordReset, loginUser, registerUser, resetPasswordWithToken, updateProfile, } from '../services/authService.js';
const router = Router();
const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
    phone: z.string().optional(),
    nationality: z.string().optional(),
});
router.post('/register', asyncHandler((req, res) => {
    const parsed = registerSchema.parse(req.body);
    const result = registerUser(parsed);
    res.status(201).json(result);
}));
router.post('/login', asyncHandler((req, res) => {
    const { email, password } = z
        .object({ email: z.string().email(), password: z.string().min(1) })
        .parse(req.body);
    const result = loginUser(email, password);
    res.json(result);
}));
router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
});
router.put('/me', requireAuth, asyncHandler((req, res) => {
    const parsed = z
        .object({
        firstName: z.string().min(1).optional(),
        lastName: z.string().min(1).optional(),
        phone: z.string().optional(),
        nationality: z.string().optional(),
        passportNumber: z.string().optional(),
        preferredCurrency: z.string().length(3).optional(),
    })
        .parse(req.body);
    const user = updateProfile(req.user.id, parsed);
    res.json({ user });
}));
router.post('/forgot-password', asyncHandler((req, res) => {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const result = createPasswordReset(email);
    res.json({
        message: 'If an account matches that email, password reset instructions have been issued.',
        // Exposed strictly for sandbox/demo testing convenience
        demoResetToken: result.token,
        expiresAt: result.expiresAt,
    });
}));
router.post('/reset-password', asyncHandler((req, res) => {
    const { token, newPassword } = z
        .object({ token: z.string().min(8), newPassword: z.string().min(6) })
        .parse(req.body);
    resetPasswordWithToken(token, newPassword);
    res.json({ message: 'Your password has been updated. You can now sign in.' });
}));
export default router;
//# sourceMappingURL=auth.js.map
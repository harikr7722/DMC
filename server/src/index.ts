import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { config } from './config.js';
import { seedDatabase } from './db/seed.js';
import { attachContext } from './middleware/auth.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import cartAndBookingRouter from './routes/cartAndBooking.js';
import publicRouter from './routes/publicRoutes.js';

// Ensure DB schema & seed data exist before serving requests
seedDatabase(false);

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(attachContext);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Solara DMC Booking Engine API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api', publicRouter);
app.use('/api', cartAndBookingRouter);
app.use('/api/admin', adminRouter);

// Serve built frontend in production
if (fs.existsSync(config.clientDistPath)) {
  app.use(express.static(config.clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(config.clientDistPath, 'index.html'));
  });
}

// 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler
app.use((err: Error & { status?: number; details?: unknown }, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed. Please check the submitted fields.',
      details: err.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
    });
    return;
  }
  const status = err.status ?? 500;
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  res.status(status).json({
    error: err.message || 'An unexpected server error occurred.',
    ...(err.details ? { details: err.details } : {}),
  });
});

app.listen(config.port, () => {
  console.log(`🚀 Solara DMC API listening on http://localhost:${config.port}`);
});

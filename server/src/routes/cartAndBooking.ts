import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { asyncHandler, requireAuth } from '../middleware/auth.js';
import {
  checkoutCart,
  estimateCancellation,
  getBookingById,
  listUserBookings,
  submitCancellationRequest,
} from '../services/bookingService.js';
import {
  addItemToCart,
  applyPromoToCart,
  buildCartView,
  getOrCreateCart,
  removeCartItem,
  revalidateCart,
  saveCartEmailForRecovery,
  updateCartItem,
} from '../services/cartService.js';
import { getVoucherData, renderVoucherHtml } from '../services/voucherService.js';

const router = Router();

// --- Unified Multi-Category Shopping Cart ---
router.get(
  '/cart',
  asyncHandler((req, res) => {
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    res.json({ cart: buildCartView(cart.id, req.currency) });
  })
);

const addItemSchema = z.object({
  category: z.enum(['hotel', 'transfer', 'activity']),
  rateOrOptionId: z.string().min(1),
  travelDate: z.string().min(8),
  endDate: z.string().optional(),
  quantity: z.number().int().min(1).max(20).optional(),
  details: z.record(z.unknown()).optional(),
  guests: z.record(z.unknown()).optional(),
});

router.post(
  '/cart/items',
  asyncHandler((req, res) => {
    const parsed = addItemSchema.parse(req.body);
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const updated = addItemToCart(cart.id, parsed, req.currency);
    res.status(201).json({ cart: updated });
  })
);

router.patch(
  '/cart/items/:itemId',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        quantity: z.number().int().min(1).max(20).optional(),
        travelDate: z.string().optional(),
        endDate: z.string().optional(),
        details: z.record(z.unknown()).optional(),
        guests: z.record(z.unknown()).optional(),
      })
      .parse(req.body);
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const updated = updateCartItem(cart.id, String(req.params.itemId), parsed, req.currency);
    res.json({ cart: updated });
  })
);

router.delete(
  '/cart/items/:itemId',
  asyncHandler((req, res) => {
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const updated = removeCartItem(cart.id, String(req.params.itemId), req.currency);
    res.json({ cart: updated });
  })
);

router.post(
  '/cart/promo',
  asyncHandler((req, res) => {
    const { code } = z.object({ code: z.string().nullable() }).parse(req.body);
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const result = applyPromoToCart(cart.id, code, req.currency);
    res.json(result);
  })
);

router.post(
  '/cart/revalidate',
  asyncHandler(async (req, res) => {
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const result = await revalidateCart(cart.id, req.currency);
    res.json(result);
  })
);

router.post(
  '/cart/recovery-email',
  asyncHandler((req, res) => {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    res.json(saveCartEmailForRecovery(cart.id, email));
  })
);

// --- Checkout & Bookings ---
const checkoutSchema = z.object({
  customer: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
    phone: z.string().min(4),
    nationality: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
    companyName: z.string().optional(),
  }),
  passengers: z.array(z.record(z.unknown())).default([]),
  specialRequests: z.string().optional(),
  paymentMethod: z.enum(['card', 'upi', 'wallet', 'bank_transfer']),
  paymentDetails: z
    .object({
      cardHolder: z.string().optional(),
      cardNumber: z.string().optional(),
      expiry: z.string().optional(),
      cvv: z.string().optional(),
      upiId: z.string().optional(),
    })
    .optional(),
  idempotencyKey: z.string().optional(),
});

router.post(
  '/checkout',
  asyncHandler(async (req, res) => {
    const parsed = checkoutSchema.parse(req.body);
    const cart = getOrCreateCart(req.cartSessionId, req.user?.id ?? null, req.currency);
    const booking = await checkoutCart({
      cartId: cart.id,
      userId: req.user?.id ?? null,
      ...parsed,
      currency: req.currency,
    });
    res.status(201).json({ booking });
  })
);

router.get(
  '/bookings',
  requireAuth,
  asyncHandler((req, res) => {
    const bookings = listUserBookings(req.user!.id);
    res.json({ bookings });
  })
);

router.get(
  '/bookings/:idOrRef',
  asyncHandler((req, res) => {
    const booking = getBookingById(String(req.params.idOrRef), req.user?.role === 'admin');
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    res.json({ booking });
  })
);

router.get(
  '/bookings/:idOrRef/cancel-estimate',
  asyncHandler((req, res) => {
    const bookingItemId = typeof req.query.itemId === 'string' ? req.query.itemId : undefined;
    const estimate = estimateCancellation(String(req.params.idOrRef), bookingItemId);
    if (!estimate) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    res.json({ estimate });
  })
);

router.post(
  '/bookings/:idOrRef/cancel',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        bookingItemId: z.string().optional(),
        reason: z.string().min(3),
        notes: z.string().optional(),
      })
      .parse(req.body);
    const result = submitCancellationRequest({
      bookingId: String(req.params.idOrRef),
      bookingItemId: parsed.bookingItemId,
      userId: req.user?.id ?? null,
      reason: parsed.reason,
      notes: parsed.notes,
    });
    res.status(201).json(result);
  })
);

// --- E-Vouchers ---
router.get('/vouchers/:voucherCode', (req, res) => {
  const data = getVoucherData(String(req.params.voucherCode));
  if (!data) {
    res.status(404).json({ error: 'Voucher not found.' });
    return;
  }
  res.json({ voucher: data });
});

router.get('/vouchers/:voucherCode/html', (req, res) => {
  const html = renderVoucherHtml(String(req.params.voucherCode));
  if (!html) {
    res.status(404).send('<h1>Voucher not found</h1>');
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// --- Support Tickets ---
router.post(
  '/support/tickets',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        name: z.string().min(1),
        email: z.string().email(),
        bookingReference: z.string().optional(),
        subject: z.string().min(3),
        category: z.string().min(2),
        message: z.string().min(10),
      })
      .parse(req.body);
    const db = getDb();
    const id = `tkt_${crypto.randomUUID().slice(0, 12)}`;
    const ticketNumber = `SUP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO support_tickets (id, ticket_number, user_id, name, email, booking_reference, subject, category, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    ).run(
      id,
      ticketNumber,
      req.user?.id ?? null,
      parsed.name,
      parsed.email,
      parsed.bookingReference ?? null,
      parsed.subject,
      parsed.category,
      parsed.message,
      now
    );
    res.status(201).json({
      ticket: { id, ticketNumber, status: 'open', createdAt: now, ...parsed },
    });
  })
);

router.get(
  '/support/tickets',
  requireAuth,
  asyncHandler((req, res) => {
    const db = getDb();
    const tickets = db
      .prepare('SELECT * FROM support_tickets WHERE user_id = ? OR email = ? ORDER BY created_at DESC')
      .all(req.user!.id, req.user!.email);
    res.json({ tickets });
  })
);

export default router;

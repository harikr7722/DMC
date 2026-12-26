import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb, parseJson } from '../db/database.js';
import { asyncHandler, requireAdmin } from '../middleware/auth.js';
import { getBookingById } from '../services/bookingService.js';
import { roundMoney } from '../services/currencyService.js';
import { listMappings } from '../services/mappingEngine.js';
import { invalidateSearchCache } from '../services/searchEngine.js';

const router = Router();
router.use(requireAdmin);

// Dashboard KPIs
router.get('/overview', (_req, res) => {
  const db = getDb();
  const revenue = db
    .prepare(
      `SELECT COUNT(*) AS booking_count,
              COALESCE(SUM(total_usd), 0) AS gross_revenue,
              COALESCE(SUM(total_markup_usd), 0) AS total_margin,
              COALESCE(SUM(discount_usd), 0) AS total_discounts
       FROM bookings WHERE status != 'failed'`
    )
    .get() as { booking_count: number; gross_revenue: number; total_margin: number; total_discounts: number };

  const activeCarts = (db.prepare("SELECT COUNT(*) AS c FROM carts WHERE status IN ('active','abandoned')").get() as { c: number }).c;
  const openTickets = (db.prepare("SELECT COUNT(*) AS c FROM support_tickets WHERE status = 'open'").get() as { c: number }).c;
  const pendingCancels = (db.prepare("SELECT COUNT(*) AS c FROM cancellation_requests WHERE status = 'pending'").get() as { c: number }).c;
  const hotelCount = (db.prepare('SELECT COUNT(*) AS c FROM hotels').get() as { c: number }).c;
  const transferCount = (db.prepare('SELECT COUNT(*) AS c FROM transfers').get() as { c: number }).c;
  const activityCount = (db.prepare('SELECT COUNT(*) AS c FROM activities').get() as { c: number }).c;
  const mappingCount = (db.prepare('SELECT COUNT(*) AS c FROM product_mappings').get() as { c: number }).c;

  const byCategory = db
    .prepare(
      `SELECT category, COUNT(*) AS items, COALESCE(SUM(selling_price_usd), 0) AS revenue, COALESCE(SUM(markup_usd), 0) AS margin
       FROM booking_items GROUP BY category`
    )
    .all();

  res.json({
    kpis: {
      bookingCount: revenue.booking_count,
      grossRevenueUsd: roundMoney(revenue.gross_revenue, 'USD'),
      totalMarginUsd: roundMoney(revenue.total_margin, 'USD'),
      totalDiscountsUsd: roundMoney(revenue.total_discounts, 'USD'),
      activeCarts,
      openTickets,
      pendingCancels,
      inventory: { hotels: hotelCount, transfers: transferCount, activities: activityCount },
      mappingCount,
    },
    byCategory,
  });
});

// Suppliers
router.get('/suppliers', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY priority ASC').all() as Array<Record<string, unknown>>;
  res.json({
    suppliers: rows.map((s) => ({
      ...s,
      categories: parseJson<string[]>(s.categories_json as string, []),
    })),
  });
});

router.patch(
  '/suppliers/:id',
  asyncHandler((req, res) => {
    const { status } = z.object({ status: z.enum(['active', 'paused', 'degraded']) }).parse(req.body);
    const db = getDb();
    db.prepare('UPDATE suppliers SET status = ? WHERE id = ?').run(status, String(req.params.id));
    invalidateSearchCache();
    res.json({ updated: true });
  })
);

// Pricing & Markup Rules CRUD
router.get('/markup-rules', (_req, res) => {
  const db = getDb();
  const rules = db
    .prepare(
      `SELECT mr.*, d.name AS destination_name, s.name AS supplier_name
       FROM markup_rules mr
       LEFT JOIN destinations d ON d.id = mr.destination_id
       LEFT JOIN suppliers s ON s.id = mr.supplier_id
       ORDER BY mr.priority DESC, mr.created_at DESC`
    )
    .all();
  res.json({ rules });
});

router.post(
  '/markup-rules',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        name: z.string().min(2),
        scope: z.enum(['global', 'category', 'destination', 'supplier', 'product']),
        category: z.enum(['hotel', 'transfer', 'activity']).nullable().optional(),
        destinationId: z.string().nullable().optional(),
        supplierId: z.string().nullable().optional(),
        productId: z.string().nullable().optional(),
        markupType: z.enum(['percentage', 'fixed']),
        markupValue: z.number().min(0).max(10000),
        minMarginUsd: z.number().min(0).default(0),
        priority: z.number().int().min(1).max(1000).default(60),
        description: z.string().optional(),
      })
      .parse(req.body);
    const db = getDb();
    const id = `mk_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO markup_rules (id, name, scope, category, destination_id, supplier_id, product_id, markup_type, markup_value, min_margin_usd, priority, is_active, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    ).run(
      id,
      parsed.name,
      parsed.scope,
      parsed.category ?? null,
      parsed.destinationId ?? null,
      parsed.supplierId ?? null,
      parsed.productId ?? null,
      parsed.markupType,
      parsed.markupValue,
      parsed.minMarginUsd,
      parsed.priority,
      parsed.description ?? null,
      now,
      now
    );
    invalidateSearchCache();
    res.status(201).json({ id });
  })
);

router.patch(
  '/markup-rules/:id',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        markupValue: z.number().min(0).optional(),
        markupType: z.enum(['percentage', 'fixed']).optional(),
        priority: z.number().int().optional(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    const db = getDb();
    const existing = db.prepare('SELECT * FROM markup_rules WHERE id = ?').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Markup rule not found.' });
      return;
    }
    db.prepare(
      'UPDATE markup_rules SET markup_value = ?, markup_type = ?, priority = ?, is_active = ?, updated_at = ? WHERE id = ?'
    ).run(
      parsed.markupValue ?? (existing.markup_value as number),
      parsed.markupType ?? (existing.markup_type as string),
      parsed.priority ?? (existing.priority as number),
      parsed.isActive !== undefined ? (parsed.isActive ? 1 : 0) : (existing.is_active as number),
      new Date().toISOString(),
      String(req.params.id)
    );
    invalidateSearchCache();
    res.json({ updated: true });
  })
);

router.delete('/markup-rules/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM markup_rules WHERE id = ?').run(String(req.params.id));
  invalidateSearchCache();
  res.json({ deleted: true });
});

// Product Mappings
router.get('/mappings', (req, res) => {
  const mappings = listMappings({
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    supplierId: typeof req.query.supplierId === 'string' ? req.query.supplierId : undefined,
  });
  res.json({ mappings });
});

// Promo Codes
router.get('/promo-codes', (_req, res) => {
  const db = getDb();
  const promoCodes = db.prepare('SELECT * FROM promo_codes ORDER BY code ASC').all();
  res.json({ promoCodes });
});

router.post(
  '/promo-codes',
  asyncHandler((req, res) => {
    const parsed = z
      .object({
        code: z.string().min(3).max(30),
        title: z.string().min(2),
        description: z.string().min(2),
        discountType: z.enum(['percentage', 'fixed']),
        discountValue: z.number().positive(),
        maxDiscountUsd: z.number().positive().nullable().optional(),
        minSpendUsd: z.number().min(0).default(0),
        applicableCategory: z.enum(['hotel', 'transfer', 'activity']).nullable().optional(),
        validFrom: z.string().default('2025-01-01'),
        validTo: z.string().default('2028-12-31'),
      })
      .parse(req.body);
    const db = getDb();
    const id = `prm_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      `INSERT INTO promo_codes (id, code, title, description, discount_type, discount_value, max_discount_usd, min_spend_usd, applicable_category, usage_limit, used_count, valid_from, valid_to, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1000, 0, ?, ?, 1)`
    ).run(
      id,
      parsed.code.toUpperCase().trim(),
      parsed.title,
      parsed.description,
      parsed.discountType,
      parsed.discountValue,
      parsed.maxDiscountUsd ?? null,
      parsed.minSpendUsd,
      parsed.applicableCategory ?? null,
      parsed.validFrom,
      parsed.validTo
    );
    res.status(201).json({ id });
  })
);

router.patch(
  '/promo-codes/:id',
  asyncHandler((req, res) => {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    const db = getDb();
    db.prepare('UPDATE promo_codes SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, String(req.params.id));
    res.json({ updated: true });
  })
);

// Inventory adjustment (Direct Contracting rates & rooms)
router.get('/inventory', (_req, res) => {
  const db = getDb();
  const roomRates = db
    .prepare(
      `SELECT rr.id, h.name AS hotel_name, d.name AS destination_name, hr.name AS room_name,
              s.name AS supplier_name, rr.board_basis, rr.rate_plan_name, rr.net_price_usd,
              rr.rooms_available, rr.is_direct_contract
       FROM room_rates rr
       JOIN hotels h ON h.id = rr.hotel_id
       JOIN destinations d ON d.id = h.destination_id
       JOIN hotel_rooms hr ON hr.id = rr.room_id
       JOIN suppliers s ON s.id = rr.supplier_id
       ORDER BY d.name, h.name, rr.net_price_usd`
    )
    .all();

  const transfers = db
    .prepare(
      `SELECT t.id, t.name, d.name AS destination_name, s.name AS supplier_name, t.service_mode,
              t.vehicle_category, t.max_passengers, t.net_price_usd, t.status
       FROM transfers t
       JOIN destinations d ON d.id = t.destination_id
       JOIN suppliers s ON s.id = t.supplier_id
       ORDER BY d.name, t.name`
    )
    .all();

  const activityTickets = db
    .prepare(
      `SELECT at.id, a.name AS activity_name, d.name AS destination_name, s.name AS supplier_name,
              at.name AS ticket_name, at.adult_net_usd, at.child_net_usd, at.daily_capacity
       FROM activity_tickets at
       JOIN activities a ON a.id = at.activity_id
       JOIN destinations d ON d.id = a.destination_id
       JOIN suppliers s ON s.id = a.supplier_id
       ORDER BY d.name, a.name`
    )
    .all();

  res.json({ roomRates, transfers, activityTickets });
});

router.patch(
  '/inventory/room-rate/:id',
  asyncHandler((req, res) => {
    const parsed = z
      .object({ netPriceUsd: z.number().positive().optional(), roomsAvailable: z.number().int().min(0).optional() })
      .parse(req.body);
    const db = getDb();
    const row = db.prepare('SELECT net_price_usd, rooms_available FROM room_rates WHERE id = ?').get(String(req.params.id)) as
      | { net_price_usd: number; rooms_available: number }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Rate not found.' });
      return;
    }
    db.prepare('UPDATE room_rates SET net_price_usd = ?, rooms_available = ?, updated_at = ? WHERE id = ?').run(
      parsed.netPriceUsd ?? row.net_price_usd,
      parsed.roomsAvailable ?? row.rooms_available,
      new Date().toISOString(),
      String(req.params.id)
    );
    invalidateSearchCache();
    res.json({ updated: true });
  })
);

// Bookings & Cancellation Approvals
router.get('/bookings', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT id FROM bookings ORDER BY created_at DESC LIMIT 100').all() as Array<{ id: string }>;
  res.json({ bookings: rows.map((r) => getBookingById(r.id, true)).filter(Boolean) });
});

router.get('/cancellations', (_req, res) => {
  const db = getDb();
  const requests = db
    .prepare(
      `SELECT cr.*, b.booking_reference, b.total_usd, b.currency
       FROM cancellation_requests cr
       JOIN bookings b ON b.id = cr.booking_id
       ORDER BY cr.created_at DESC`
    )
    .all();
  res.json({ requests });
});

router.patch(
  '/cancellations/:id',
  asyncHandler((req, res) => {
    const { action, adminNotes } = z
      .object({ action: z.enum(['approve', 'reject']), adminNotes: z.string().optional() })
      .parse(req.body);
    const db = getDb();
    const reqRow = db.prepare('SELECT * FROM cancellation_requests WHERE id = ?').get(String(req.params.id)) as
      | { id: string; booking_id: string; booking_item_id: string | null }
      | undefined;
    if (!reqRow) {
      res.status(404).json({ error: 'Cancellation request not found.' });
      return;
    }
    const now = new Date().toISOString();
    const newStatus = action === 'approve' ? 'completed' : 'rejected';
    db.prepare('UPDATE cancellation_requests SET status = ?, admin_notes = ?, resolved_at = ? WHERE id = ?').run(
      newStatus,
      adminNotes ?? null,
      now,
      reqRow.id
    );
    if (action === 'approve') {
      if (reqRow.booking_item_id) {
        db.prepare("UPDATE booking_items SET status = 'cancelled' WHERE id = ?").run(reqRow.booking_item_id);
        db.prepare("UPDATE bookings SET status = 'partially_cancelled', payment_status = 'partially_refunded', updated_at = ? WHERE id = ?").run(now, reqRow.booking_id);
      } else {
        db.prepare("UPDATE booking_items SET status = 'cancelled' WHERE booking_id = ?").run(reqRow.booking_id);
        db.prepare("UPDATE bookings SET status = 'cancelled', payment_status = 'refunded', updated_at = ? WHERE id = ?").run(now, reqRow.booking_id);
      }
    } else {
      if (reqRow.booking_item_id) {
        db.prepare("UPDATE booking_items SET status = 'confirmed' WHERE id = ?").run(reqRow.booking_item_id);
      } else {
        db.prepare("UPDATE booking_items SET status = 'confirmed' WHERE booking_id = ?").run(reqRow.booking_id);
      }
      db.prepare("UPDATE bookings SET status = 'confirmed', updated_at = ? WHERE id = ?").run(now, reqRow.booking_id);
    }
    res.json({ updated: true, status: newStatus });
  })
);

// Abandoned / Active Carts Monitor
router.get('/carts', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.id, c.status, c.customer_email, c.updated_at, c.promo_code,
              COUNT(ci.id) AS item_count, COALESCE(SUM(ci.selling_price_usd), 0) AS value_usd
       FROM carts c
       LEFT JOIN cart_items ci ON ci.cart_id = c.id
       WHERE c.status IN ('active', 'abandoned')
       GROUP BY c.id
       HAVING item_count > 0
       ORDER BY c.updated_at DESC
       LIMIT 50`
    )
    .all();
  res.json({ carts: rows });
});

router.get('/support-tickets', (_req, res) => {
  const db = getDb();
  const tickets = db.prepare('SELECT * FROM support_tickets ORDER BY created_at DESC').all();
  res.json({ tickets });
});

router.get('/destinations-list', (_req, res) => {
  const db = getDb();
  const destinations = db.prepare('SELECT id, name, country FROM destinations ORDER BY name').all();
  res.json({ destinations });
});

export default router;

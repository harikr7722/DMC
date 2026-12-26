import crypto from 'node:crypto';
import { getDb, parseJson, withTransaction } from '../db/database.js';
import { buildCartView, revalidateCart } from './cartService.js';
import { convertFromUsd, getFxRate, normalizeCurrency, roundMoney } from './currencyService.js';

export interface CustomerInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality?: string;
  address?: string;
  city?: string;
  country?: string;
  companyName?: string;
}

export interface CheckoutInput {
  cartId: string;
  userId: string | null;
  customer: CustomerInfo;
  passengers: Array<Record<string, unknown>>;
  specialRequests?: string;
  paymentMethod: 'card' | 'upi' | 'wallet' | 'bank_transfer';
  paymentDetails?: {
    cardHolder?: string;
    cardNumber?: string;
    expiry?: string;
    cvv?: string;
    upiId?: string;
  };
  idempotencyKey?: string;
  currency?: string;
}

function makeRef(prefix: string): string {
  const num = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${num}`;
}

function detectCardBrand(cardNumber?: string): string {
  const digits = (cardNumber ?? '').replace(/\D/g, '');
  if (digits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

export async function checkoutCart(input: CheckoutInput) {
  const db = getDb();

  // Idempotency guard against duplicate payment submission
  if (input.idempotencyKey) {
    const existingPay = db
      .prepare('SELECT booking_id FROM payments WHERE idempotency_key = ?')
      .get(input.idempotencyKey) as { booking_id: string } | undefined;
    if (existingPay) {
      return getBookingById(existingPay.booking_id);
    }
  }

  const cartSnapshot = buildCartView(input.cartId, input.currency);
  if (!cartSnapshot || cartSnapshot.items.length === 0) {
    throw Object.assign(new Error('Your shopping cart is empty.'), { status: 400 });
  }

  // Step 1: Pre-book live availability & price revalidation
  const validation = await revalidateCart(input.cartId, input.currency);
  if (!validation.valid) {
    throw Object.assign(
      new Error('Some items in your cart are no longer available. Please review your cart.'),
      { status: 409, details: validation.issues }
    );
  }

  const cart = validation.cart!;
  const currency = normalizeCurrency(input.currency ?? cart.currency);
  const fxRate = getFxRate(currency);

  // Step 2: Simulate Payment Gateway (cards ending in 0002 simulate a decline)
  const digits = (input.paymentDetails?.cardNumber ?? '').replace(/\D/g, '');
  if (input.paymentMethod === 'card' && digits.endsWith('0002')) {
    throw Object.assign(new Error('Payment declined by issuer (test decline card ending in 0002).'), {
      status: 402,
    });
  }

  // Step 3: Atomic booking creation, inventory decrement, promo usage increment, payment record & cart conversion
  const bookingId = withTransaction((tx) => {
    const id = `bkg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const bookingRef = makeRef('SLR');
    const now = new Date().toISOString();
    const totalDisplay = convertFromUsd(cart.totalUsd, currency);

    tx.prepare(
      `INSERT INTO bookings (
        id, booking_reference, user_id, cart_id, status, currency, fx_rate,
        subtotal_net_usd, total_markup_usd, subtotal_selling_usd, promo_code, discount_usd,
        tax_usd, total_usd, total_display, customer_json, passengers_json, special_requests,
        payment_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
    ).run(
      id,
      bookingRef,
      input.userId,
      cart.id,
      currency,
      fxRate,
      cart.subtotalNetUsd,
      cart.totalMarkupUsd,
      cart.subtotalSellingUsd,
      cart.promoCode,
      cart.discountUsd,
      cart.taxUsd,
      cart.totalUsd,
      totalDisplay,
      JSON.stringify(input.customer),
      JSON.stringify(input.passengers ?? []),
      input.specialRequests?.trim() ?? null,
      now,
      now
    );

    const rawCartItems = tx
      .prepare('SELECT * FROM cart_items WHERE cart_id = ?')
      .all(cart.id) as Array<{
      id: string;
      category: string;
      supplier_id: string;
      internal_product_id: string;
      rate_or_option_id: string;
      product_name: string;
      subtitle: string;
      image: string;
      destination_name: string;
      travel_date: string;
      end_date: string | null;
      quantity: number;
      details_json: string;
      guests_json: string;
      net_price_usd: number;
      markup_usd: number;
      selling_price_usd: number;
      tax_usd: number;
      cancellation_policy: string;
      is_refundable: number;
      cancellation_days: number;
      availability_ref: string;
    }>;

    for (const item of rawCartItems) {
      const sup = tx.prepare('SELECT name, code FROM suppliers WHERE id = ?').get(item.supplier_id) as
        | { name: string; code: string }
        | undefined;
      const supplierBookingRef = makeRef(sup?.code?.slice(0, 4) ?? 'SUP');
      const voucherCode = makeRef('VCH');
      const itemTotalUsd = roundMoney(item.selling_price_usd + item.tax_usd, 'USD');

      tx.prepare(
        `INSERT INTO booking_items (
          id, booking_id, category, supplier_id, supplier_name, supplier_booking_ref,
          internal_product_id, product_name, subtitle, image, destination_name,
          travel_date, end_date, quantity, details_json, guests_json,
          net_price_usd, markup_usd, selling_price_usd, tax_usd, total_usd,
          cancellation_policy, is_refundable, cancellation_days, availability_ref,
          status, voucher_code, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)`
      ).run(
        `bi_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
        id,
        item.category,
        item.supplier_id,
        sup?.name ?? 'Direct Contracting',
        supplierBookingRef,
        item.internal_product_id,
        item.product_name,
        item.subtitle,
        item.image,
        item.destination_name,
        item.travel_date,
        item.end_date,
        item.quantity,
        item.details_json,
        item.guests_json,
        item.net_price_usd,
        item.markup_usd,
        item.selling_price_usd,
        item.tax_usd,
        itemTotalUsd,
        item.cancellation_policy,
        item.is_refundable,
        item.cancellation_days,
        item.availability_ref,
        voucherCode,
        now
      );

      // Decrement live room / ticket inventory safely
      if (item.category === 'hotel') {
        tx.prepare(
          'UPDATE room_rates SET rooms_available = MAX(0, rooms_available - ?) WHERE id = ?'
        ).run(item.quantity, item.rate_or_option_id);
      } else if (item.category === 'activity') {
        tx.prepare(
          'UPDATE activity_tickets SET daily_capacity = MAX(0, daily_capacity - ?) WHERE id = ?'
        ).run(item.quantity, item.rate_or_option_id);
      }
    }

    // Record Payment
    const payId = `pay_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const cardLast4 = digits.length >= 4 ? digits.slice(-4) : null;
    tx.prepare(
      `INSERT INTO payments (
        id, booking_id, idempotency_key, method, provider, provider_ref,
        card_brand, card_last4, amount_usd, amount_display, currency, status, metadata_json, created_at
      ) VALUES (?, ?, ?, ?, 'SolaraPay Gateway (Sandbox)', ?, ?, ?, ?, ?, ?, 'succeeded', ?, ?)`
    ).run(
      payId,
      id,
      input.idempotencyKey ?? null,
      input.paymentMethod,
      makeRef('TXN'),
      input.paymentMethod === 'card' ? detectCardBrand(digits) : null,
      cardLast4,
      cart.totalUsd,
      totalDisplay,
      currency,
      JSON.stringify({ upiId: input.paymentDetails?.upiId ?? null }),
      now
    );

    // Promo usage increment
    if (cart.promoCode) {
      tx.prepare('UPDATE promo_codes SET used_count = used_count + 1 WHERE UPPER(code) = ?').run(
        cart.promoCode.toUpperCase()
      );
    }

    // Loyalty points award for signed-in users
    if (input.userId) {
      const pts = Math.round(cart.totalUsd * 0.5);
      tx.prepare('UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?').run(pts, input.userId);
    }

    // Mark cart converted & clear items
    tx.prepare("UPDATE carts SET status = 'converted', updated_at = ? WHERE id = ?").run(now, cart.id);
    tx.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);

    // Queue confirmation notification
    tx.prepare(
      `INSERT INTO notifications (id, user_id, recipient, channel, template, subject, payload_json, created_at)
       VALUES (?, ?, ?, 'email', 'booking_confirmation', ?, ?, ?)`
    ).run(
      `ntf_${crypto.randomUUID().slice(0, 12)}`,
      input.userId,
      input.customer.email,
      `Booking Confirmed — ${bookingRef} | Solara DMC`,
      JSON.stringify({ bookingReference: bookingRef, totalUsd: cart.totalUsd, items: rawCartItems.length }),
      now
    );

    return id;
  });

  return getBookingById(bookingId);
}

export function getBookingById(bookingId: string, includeAdminFields = false) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM bookings WHERE id = ? OR booking_reference = ?').get(bookingId, bookingId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const items = db
    .prepare('SELECT * FROM booking_items WHERE booking_id = ? ORDER BY created_at ASC')
    .all(row.id as string) as Array<Record<string, unknown>>;

  const payments = db
    .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC')
    .all(row.id as string) as Array<Record<string, unknown>>;

  const cancellations = db
    .prepare('SELECT * FROM cancellation_requests WHERE booking_id = ? ORDER BY created_at DESC')
    .all(row.id as string) as Array<Record<string, unknown>>;

  const currency = normalizeCurrency(row.currency as string);

  return {
    id: row.id as string,
    bookingReference: row.booking_reference as string,
    userId: row.user_id as string | null,
    status: row.status as string,
    paymentStatus: row.payment_status as string,
    currency,
    fxRate: row.fx_rate as number,
    subtotalSellingDisplay: convertFromUsd(row.subtotal_selling_usd as number, currency),
    discountDisplay: convertFromUsd(row.discount_usd as number, currency),
    taxDisplay: convertFromUsd(row.tax_usd as number, currency),
    totalDisplay: row.total_display as number,
    subtotalSellingUsd: row.subtotal_selling_usd as number,
    discountUsd: row.discount_usd as number,
    taxUsd: row.tax_usd as number,
    totalUsd: row.total_usd as number,
    ...(includeAdminFields
      ? {
          subtotalNetUsd: row.subtotal_net_usd as number,
          totalMarkupUsd: row.total_markup_usd as number,
        }
      : {}),
    promoCode: row.promo_code as string | null,
    customer: parseJson<CustomerInfo>(row.customer_json as string, {} as CustomerInfo),
    passengers: parseJson<Array<Record<string, unknown>>>(row.passengers_json as string, []),
    specialRequests: row.special_requests as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    items: items.map((i) => ({
      id: i.id as string,
      category: i.category as string,
      supplierId: i.supplier_id as string,
      supplierName: i.supplier_name as string,
      supplierBookingRef: i.supplier_booking_ref as string,
      internalProductId: i.internal_product_id as string,
      productName: i.product_name as string,
      subtitle: i.subtitle as string,
      image: i.image as string,
      destinationName: i.destination_name as string,
      travelDate: i.travel_date as string,
      endDate: i.end_date as string | null,
      quantity: i.quantity as number,
      details: parseJson<Record<string, unknown>>(i.details_json as string, {}),
      guests: parseJson<Record<string, unknown>>(i.guests_json as string, {}),
      sellingPriceDisplay: convertFromUsd(i.selling_price_usd as number, currency),
      taxDisplay: convertFromUsd(i.tax_usd as number, currency),
      totalDisplay: convertFromUsd(i.total_usd as number, currency),
      totalUsd: i.total_usd as number,
      ...(includeAdminFields
        ? {
            netPriceUsd: i.net_price_usd as number,
            markupUsd: i.markup_usd as number,
          }
        : {}),
      cancellationPolicy: i.cancellation_policy as string,
      isRefundable: Boolean(i.is_refundable),
      cancellationDays: i.cancellation_days as number,
      availabilityRef: i.availability_ref as string,
      status: i.status as string,
      voucherCode: i.voucher_code as string,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      method: p.method,
      provider: p.provider,
      providerRef: p.provider_ref,
      cardBrand: p.card_brand,
      cardLast4: p.card_last4,
      amountDisplay: p.amount_display,
      currency: p.currency,
      status: p.status,
      createdAt: p.created_at,
    })),
    cancellationRequests: cancellations.map((c) => ({
      id: c.id,
      bookingItemId: c.booking_item_id,
      reason: c.reason,
      notes: c.notes,
      estimatedPenaltyUsd: c.estimated_penalty_usd,
      estimatedRefundUsd: c.estimated_refund_usd,
      status: c.status,
      adminNotes: c.admin_notes,
      createdAt: c.created_at,
      resolvedAt: c.resolved_at,
    })),
  };
}

export function listUserBookings(userId: string) {
  const db = getDb();
  const rows = db
    .prepare('SELECT id FROM bookings WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{ id: string }>;
  return rows.map((r) => getBookingById(r.id)).filter(Boolean);
}

export function estimateCancellation(bookingId: string, bookingItemId?: string) {
  const booking = getBookingById(bookingId);
  if (!booking) return null;

  const targets = bookingItemId
    ? booking.items.filter((i) => i.id === bookingItemId)
    : booking.items.filter((i) => i.status === 'confirmed');

  let totalPenaltyUsd = 0;
  let totalRefundUsd = 0;

  const breakdown = targets.map((item) => {
    const daysUntil = Math.ceil(
      (new Date(`${item.travelDate}T00:00:00Z`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    let penaltyUsd = 0;
    let policyNote = '';

    if (!item.isRefundable) {
      penaltyUsd = item.totalUsd;
      policyNote = 'Non-refundable rate — 100% penalty applies.';
    } else if (daysUntil >= item.cancellationDays) {
      penaltyUsd = 0;
      policyNote = `Free cancellation (${daysUntil} days prior to service).`;
    } else if (daysUntil > 0) {
      penaltyUsd = roundMoney(item.totalUsd * 0.5, 'USD');
      policyNote = `Within ${item.cancellationDays}-day cutoff — 50% cancellation fee applies.`;
    } else {
      penaltyUsd = item.totalUsd;
      policyNote = 'Same-day / past travel date — 100% penalty applies.';
    }

    const refundUsd = roundMoney(Math.max(0, item.totalUsd - penaltyUsd), 'USD');
    totalPenaltyUsd += penaltyUsd;
    totalRefundUsd += refundUsd;

    return {
      bookingItemId: item.id,
      productName: item.productName,
      category: item.category,
      travelDate: item.travelDate,
      itemTotalUsd: item.totalUsd,
      penaltyUsd,
      refundUsd,
      policyNote,
    };
  });

  return {
    bookingReference: booking.bookingReference,
    currency: booking.currency,
    totalPenaltyUsd: roundMoney(totalPenaltyUsd, 'USD'),
    totalRefundUsd: roundMoney(totalRefundUsd, 'USD'),
    totalPenaltyDisplay: convertFromUsd(totalPenaltyUsd, booking.currency),
    totalRefundDisplay: convertFromUsd(totalRefundUsd, booking.currency),
    breakdown,
  };
}

export function submitCancellationRequest(input: {
  bookingId: string;
  bookingItemId?: string;
  userId: string | null;
  reason: string;
  notes?: string;
}) {
  const db = getDb();
  const booking = getBookingById(input.bookingId);
  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { status: 404 });
  }
  const estimate = estimateCancellation(booking.id, input.bookingItemId);
  const id = `cnl_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO cancellation_requests (
      id, booking_id, booking_item_id, user_id, reason, notes,
      estimated_penalty_usd, estimated_refund_usd, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
  ).run(
    id,
    booking.id,
    input.bookingItemId ?? null,
    input.userId,
    input.reason,
    input.notes?.trim() ?? null,
    estimate?.totalPenaltyUsd ?? 0,
    estimate?.totalRefundUsd ?? 0,
    now
  );

  if (input.bookingItemId) {
    db.prepare("UPDATE booking_items SET status = 'cancellation_requested' WHERE id = ?").run(input.bookingItemId);
    db.prepare("UPDATE bookings SET status = 'cancellation_requested', updated_at = ? WHERE id = ?").run(now, booking.id);
  } else {
    db.prepare("UPDATE booking_items SET status = 'cancellation_requested' WHERE booking_id = ? AND status = 'confirmed'").run(booking.id);
    db.prepare("UPDATE bookings SET status = 'cancellation_requested', updated_at = ? WHERE id = ?").run(now, booking.id);
  }

  return {
    id,
    status: 'pending',
    estimate,
    booking: getBookingById(booking.id),
  };
}

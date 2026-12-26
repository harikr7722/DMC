import crypto from 'node:crypto';
import { config, type SupportedCurrency } from '../config.js';
import { getDb, parseJson } from '../db/database.js';
import { convertFromUsd, normalizeCurrency, roundMoney } from './currencyService.js';
import { calculatePrice, evaluatePromoCode, type ProductCategory } from './pricingEngine.js';
import { calculateNights } from './searchEngine.js';
import { getAdapterBySupplierId } from './suppliers/adapters.js';

export interface CartItemInput {
  category: ProductCategory;
  rateOrOptionId: string; // room_rates.id | transfers.id | activity_tickets.id
  travelDate: string;
  endDate?: string;
  quantity?: number;
  details?: Record<string, unknown>;
  guests?: Record<string, unknown>;
}

interface CartRow {
  id: string;
  session_id: string;
  user_id: string | null;
  promo_code: string | null;
  currency: string;
  status: string;
  customer_email: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

interface CartItemRow {
  id: string;
  cart_id: string;
  category: ProductCategory;
  supplier_id: string;
  supplier_product_ref: string;
  internal_product_id: string;
  rate_or_option_id: string;
  product_name: string;
  subtitle: string;
  image: string;
  destination_id: string;
  destination_name: string;
  travel_date: string;
  end_date: string | null;
  quantity: number;
  details_json: string;
  guests_json: string;
  unit_net_usd: number;
  net_price_usd: number;
  markup_usd: number;
  selling_price_usd: number;
  tax_usd: number;
  currency: string;
  cancellation_policy: string;
  is_refundable: number;
  cancellation_days: number;
  availability_ref: string;
  pricing_audit_json: string;
  booking_status: string;
  last_validated_at: string;
  created_at: string;
}

export function getOrCreateCart(sessionId: string, userId: string | null, currencyInput?: string): CartRow {
  const db = getDb();
  const currency = normalizeCurrency(currencyInput);

  // Check if user already has an active cart
  let cart: CartRow | undefined;
  if (userId) {
    cart = db
      .prepare("SELECT * FROM carts WHERE user_id = ? AND status IN ('active', 'abandoned') ORDER BY updated_at DESC LIMIT 1")
      .get(userId) as CartRow | undefined;
  }
  if (!cart) {
    cart = db
      .prepare("SELECT * FROM carts WHERE session_id = ? AND status IN ('active', 'abandoned') ORDER BY updated_at DESC LIMIT 1")
      .get(sessionId) as CartRow | undefined;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.cartExpiryHours * 60 * 60 * 1000).toISOString();

  if (cart) {
    // Re-activate if it was abandoned and attach userId if logged in
    const nextUserId = cart.user_id ?? userId;
    if (cart.status === 'abandoned' || (userId && !cart.user_id) || cart.currency !== currency) {
      db.prepare(
        "UPDATE carts SET status = 'active', user_id = ?, currency = ?, updated_at = ?, expires_at = ? WHERE id = ?"
      ).run(nextUserId, currency, now.toISOString(), expiresAt, cart.id);
      cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cart.id) as unknown as CartRow;
    }
    return cart;
  }

  const id = `crt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  db.prepare(
    `INSERT INTO carts (id, session_id, user_id, currency, status, created_at, updated_at, expires_at)
     VALUES (?, ?, ?, ?, 'active', ?, ?, ?)`
  ).run(id, sessionId, userId, currency, now.toISOString(), now.toISOString(), expiresAt);
  return db.prepare('SELECT * FROM carts WHERE id = ?').get(id) as unknown as CartRow;
}

export function buildCartView(cartId: string, currencyOverride?: string) {
  const db = getDb();
  const cart = db.prepare('SELECT * FROM carts WHERE id = ?').get(cartId) as CartRow | undefined;
  if (!cart) return null;

  const currency: SupportedCurrency = normalizeCurrency(currencyOverride ?? cart.currency);
  const rawItems = db
    .prepare('SELECT * FROM cart_items WHERE cart_id = ? ORDER BY created_at ASC')
    .all(cartId) as unknown as CartItemRow[];

  const supplierNames = new Map<string, string>();
  const suppliers = db.prepare('SELECT id, name FROM suppliers').all() as Array<{ id: string; name: string }>;
  suppliers.forEach((s) => supplierNames.set(s.id, s.name));

  let subtotalNetUsd = 0;
  let totalMarkupUsd = 0;
  let subtotalSellingUsd = 0;
  let taxUsd = 0;

  const items = rawItems.map((r) => {
    subtotalNetUsd += r.net_price_usd;
    totalMarkupUsd += r.markup_usd;
    subtotalSellingUsd += r.selling_price_usd;
    taxUsd += r.tax_usd;

    return {
      id: r.id,
      category: r.category,
      supplierId: r.supplier_id,
      supplierName: supplierNames.get(r.supplier_id) ?? 'Partner Supplier',
      supplierProductRef: r.supplier_product_ref,
      internalProductId: r.internal_product_id,
      rateOrOptionId: r.rate_or_option_id,
      productName: r.product_name,
      subtitle: r.subtitle,
      image: r.image,
      destinationId: r.destination_id,
      destinationName: r.destination_name,
      travelDate: r.travel_date,
      endDate: r.end_date,
      quantity: r.quantity,
      details: parseJson<Record<string, unknown>>(r.details_json, {}),
      guests: parseJson<Record<string, unknown>>(r.guests_json, {}),
      sellingPriceDisplay: convertFromUsd(r.selling_price_usd, currency),
      taxDisplay: convertFromUsd(r.tax_usd, currency),
      totalDisplay: convertFromUsd(r.selling_price_usd + r.tax_usd, currency),
      sellingPriceUsd: roundMoney(r.selling_price_usd, 'USD'),
      taxUsd: roundMoney(r.tax_usd, 'USD'),
      currency,
      cancellationPolicy: r.cancellation_policy,
      isRefundable: Boolean(r.is_refundable),
      cancellationDays: r.cancellation_days,
      availabilityRef: r.availability_ref,
      bookingStatus: r.booking_status,
      lastValidatedAt: r.last_validated_at,
    };
  });

  subtotalNetUsd = roundMoney(subtotalNetUsd, 'USD');
  totalMarkupUsd = roundMoney(totalMarkupUsd, 'USD');
  subtotalSellingUsd = roundMoney(subtotalSellingUsd, 'USD');
  taxUsd = roundMoney(taxUsd, 'USD');

  let promoDiscountUsd = 0;
  let promoMessage: string | null = null;
  let appliedPromoCode: string | null = null;

  if (cart.promo_code && items.length > 0) {
    const evalRes = evaluatePromoCode(
      cart.promo_code,
      items.map((i) => ({ category: i.category, sellingPriceUsd: i.sellingPriceUsd }))
    );
    if (evalRes.valid) {
      promoDiscountUsd = evalRes.discountUsd;
      appliedPromoCode = evalRes.code;
      promoMessage = evalRes.message;
    } else {
      promoMessage = evalRes.message;
    }
  }

  // Adjust proportional tax after discount
  const discountRatio = subtotalSellingUsd > 0 ? promoDiscountUsd / subtotalSellingUsd : 0;
  const adjustedTaxUsd = roundMoney(taxUsd * (1 - discountRatio), 'USD');
  const totalUsd = roundMoney(Math.max(0, subtotalSellingUsd - promoDiscountUsd + adjustedTaxUsd), 'USD');

  return {
    id: cart.id,
    sessionId: cart.session_id,
    currency,
    status: cart.status,
    itemCount: items.length,
    categoriesPresent: Array.from(new Set(items.map((i) => i.category))),
    items,
    promoCode: appliedPromoCode,
    promoMessage,
    customerEmail: cart.customer_email,
    subtotalSellingDisplay: convertFromUsd(subtotalSellingUsd, currency),
    discountDisplay: convertFromUsd(promoDiscountUsd, currency),
    taxDisplay: convertFromUsd(adjustedTaxUsd, currency),
    totalDisplay: convertFromUsd(totalUsd, currency),
    subtotalNetUsd,
    totalMarkupUsd,
    subtotalSellingUsd,
    discountUsd: promoDiscountUsd,
    taxUsd: adjustedTaxUsd,
    totalUsd,
    updatedAt: cart.updated_at,
    expiresAt: cart.expires_at,
  };
}

export function addItemToCart(cartId: string, input: CartItemInput, currencyInput?: string) {
  const db = getDb();
  const currency = normalizeCurrency(currencyInput);
  const quantity = Math.max(1, Math.min(20, Math.round(input.quantity ?? 1)));
  const now = new Date().toISOString();

  if (input.category === 'hotel') {
    const row = db
      .prepare(
        `SELECT rr.*, hr.name AS room_name, hr.bed_type, hr.size_sqm, hr.images_json AS room_images,
                h.name AS hotel_name, h.destination_id, h.images_json AS hotel_images, d.name AS dest_name
         FROM room_rates rr
         JOIN hotel_rooms hr ON hr.id = rr.room_id
         JOIN hotels h ON h.id = rr.hotel_id
         JOIN destinations d ON d.id = h.destination_id
         WHERE rr.id = ?`
      )
      .get(input.rateOrOptionId) as
      | {
          id: string;
          hotel_id: string;
          room_id: string;
          supplier_id: string;
          supplier_hotel_ref: string;
          supplier_room_ref: string;
          rate_plan_name: string;
          board_basis: string;
          is_refundable: number;
          cancellation_days: number;
          cancellation_policy: string;
          net_price_usd: number;
          rooms_available: number;
          meal_plan_detail: string;
          room_name: string;
          bed_type: string;
          size_sqm: number;
          room_images: string;
          hotel_name: string;
          destination_id: string;
          hotel_images: string;
          dest_name: string;
        }
      | undefined;

    if (!row) {
      throw Object.assign(new Error('Selected hotel room rate not found.'), { status: 404 });
    }
    if (row.rooms_available < quantity) {
      throw Object.assign(new Error(`Only ${row.rooms_available} room(s) available.`), { status: 409 });
    }

    const checkOut = input.endDate || new Date(new Date(`${input.travelDate}T00:00:00Z`).getTime() + 86400000 * 2).toISOString().slice(0, 10);
    const nights = calculateNights(input.travelDate, checkOut);
    const netTotalUsd = row.net_price_usd * nights * quantity;
    const pricing = calculatePrice({
      netPriceUsd: netTotalUsd,
      category: 'hotel',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.hotel_id,
      currency,
      travelDate: input.travelDate,
    });

    const hotelImages = parseJson<string[]>(row.hotel_images, []);
    const roomImages = parseJson<string[]>(row.room_images, []);
    const itemId = `ci_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const availRef = `HTL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const mergedDetails = {
      ...(input.details ?? {}),
      roomId: row.room_id,
      roomName: row.room_name,
      bedType: row.bed_type,
      sizeSqm: row.size_sqm,
      ratePlanName: row.rate_plan_name,
      boardBasis: row.board_basis,
      mealPlanDetail: row.meal_plan_detail,
      nights,
      rooms: quantity,
      adults: Number((input.details?.adults as number) ?? 2),
      children: Number((input.details?.children as number) ?? 0),
      childAges: (input.details?.childAges as number[]) ?? [],
    };

    db.prepare(
      `INSERT INTO cart_items (
        id, cart_id, category, supplier_id, supplier_product_ref, internal_product_id, rate_or_option_id,
        product_name, subtitle, image, destination_id, destination_name, travel_date, end_date, quantity,
        details_json, guests_json, unit_net_usd, net_price_usd, markup_usd, selling_price_usd, tax_usd,
        currency, cancellation_policy, is_refundable, cancellation_days, availability_ref, pricing_audit_json,
        booking_status, last_validated_at, created_at
      ) VALUES (?, ?, 'hotel', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_cart', ?, ?)`
    ).run(
      itemId,
      cartId,
      row.supplier_id,
      row.supplier_room_ref,
      row.hotel_id,
      row.id,
      row.hotel_name,
      `${row.room_name} · ${row.board_basis} · ${nights} night(s)`,
      roomImages[0] ?? hotelImages[0] ?? '',
      row.destination_id,
      row.dest_name,
      input.travelDate,
      checkOut,
      quantity,
      JSON.stringify(mergedDetails),
      JSON.stringify(input.guests ?? {}),
      row.net_price_usd,
      pricing.netPriceUsd,
      pricing.markupUsd,
      pricing.sellingPriceUsd,
      pricing.taxUsd,
      currency,
      row.cancellation_policy,
      row.is_refundable,
      row.cancellation_days,
      availRef,
      JSON.stringify(pricing.appliedRules),
      now,
      now
    );
  } else if (input.category === 'transfer') {
    const row = db
      .prepare(
        `SELECT t.*, d.name AS dest_name FROM transfers t
         JOIN destinations d ON d.id = t.destination_id WHERE t.id = ?`
      )
      .get(input.rateOrOptionId) as
      | {
          id: string;
          destination_id: string;
          supplier_id: string;
          supplier_vehicle_ref: string;
          name: string;
          transfer_type: string;
          service_mode: string;
          vehicle_category: string;
          vehicle_model: string;
          pickup_location: string;
          dropoff_location: string;
          duration_minutes: number;
          max_passengers: number;
          max_luggage: number;
          net_price_usd: number;
          return_discount_pct: number;
          image: string;
          cancellation_days: number;
          cancellation_policy: string;
          dest_name: string;
        }
      | undefined;

    if (!row) {
      throw Object.assign(new Error('Selected transfer option not found.'), { status: 404 });
    }

    const tripType = input.details?.tripType === 'return' ? 'return' : 'one_way';
    const passengers = Math.max(1, Number(input.details?.passengers ?? 2));
    const perVehicleBase =
      tripType === 'return' ? row.net_price_usd * 2 * (1 - row.return_discount_pct / 100) : row.net_price_usd;
    const multiplier = row.service_mode === 'shared' ? passengers : quantity;
    const netTotalUsd = perVehicleBase * multiplier;

    const pricing = calculatePrice({
      netPriceUsd: netTotalUsd,
      category: 'transfer',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.id,
      currency,
      travelDate: input.travelDate,
    });

    const pickupLoc = String(input.details?.pickupLocation || row.pickup_location);
    const dropoffLoc = String(input.details?.dropoffLocation || row.dropoff_location);
    const pickupTime = String(input.details?.pickupTime || '10:00');
    const itemId = `ci_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const availRef = `TRF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const mergedDetails = {
      ...(input.details ?? {}),
      transferType: row.transfer_type,
      serviceMode: row.service_mode,
      vehicleCategory: row.vehicle_category,
      vehicleModel: row.vehicle_model,
      tripType,
      pickupLocation: pickupLoc,
      dropoffLocation: dropoffLoc,
      pickupTime,
      returnDate: input.endDate ?? input.details?.returnDate ?? null,
      returnTime: input.details?.returnTime ?? '14:00',
      flightNumber: input.details?.flightNumber ?? '',
      passengers,
      luggage: Number(input.details?.luggage ?? 2),
      durationMinutes: row.duration_minutes,
    };

    db.prepare(
      `INSERT INTO cart_items (
        id, cart_id, category, supplier_id, supplier_product_ref, internal_product_id, rate_or_option_id,
        product_name, subtitle, image, destination_id, destination_name, travel_date, end_date, quantity,
        details_json, guests_json, unit_net_usd, net_price_usd, markup_usd, selling_price_usd, tax_usd,
        currency, cancellation_policy, is_refundable, cancellation_days, availability_ref, pricing_audit_json,
        booking_status, last_validated_at, created_at
      ) VALUES (?, ?, 'transfer', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'in_cart', ?, ?)`
    ).run(
      itemId,
      cartId,
      row.supplier_id,
      row.supplier_vehicle_ref,
      row.id,
      row.id,
      row.name,
      `${row.service_mode === 'private' ? 'Private' : 'Shared'} ${tripType === 'return' ? 'Return' : 'One-Way'} · ${pickupLoc} → ${dropoffLoc}`,
      row.image,
      row.destination_id,
      row.dest_name,
      input.travelDate,
      tripType === 'return' ? (input.endDate ?? null) : null,
      quantity,
      JSON.stringify(mergedDetails),
      JSON.stringify(input.guests ?? {}),
      row.net_price_usd,
      pricing.netPriceUsd,
      pricing.markupUsd,
      pricing.sellingPriceUsd,
      pricing.taxUsd,
      currency,
      row.cancellation_policy,
      row.cancellation_days,
      availRef,
      JSON.stringify(pricing.appliedRules),
      now,
      now
    );
  } else {
    // Activity
    const row = db
      .prepare(
        `SELECT t.*, a.name AS activity_name, a.destination_id, a.supplier_id, a.supplier_activity_ref,
                a.category AS act_category, a.tour_type, a.duration_hours, a.meeting_point,
                a.images_json, a.cancellation_days, a.cancellation_policy, d.name AS dest_name
         FROM activity_tickets t
         JOIN activities a ON a.id = t.activity_id
         JOIN destinations d ON d.id = a.destination_id
         WHERE t.id = ?`
      )
      .get(input.rateOrOptionId) as
      | {
          id: string;
          activity_id: string;
          name: string;
          time_slots_json: string;
          adult_net_usd: number;
          child_net_usd: number;
          daily_capacity: number;
          activity_name: string;
          destination_id: string;
          supplier_id: string;
          supplier_activity_ref: string;
          act_category: string;
          tour_type: string;
          duration_hours: number;
          meeting_point: string;
          images_json: string;
          cancellation_days: number;
          cancellation_policy: string;
          dest_name: string;
        }
      | undefined;

    if (!row) {
      throw Object.assign(new Error('Selected activity ticket option not found.'), { status: 404 });
    }

    const adults = Math.max(1, Number(input.details?.adults ?? 2));
    const children = Math.max(0, Number(input.details?.children ?? 0));
    const totalPax = adults + children;
    if (row.daily_capacity < totalPax) {
      throw Object.assign(new Error(`Only ${row.daily_capacity} tickets available for this option.`), { status: 409 });
    }

    const timeSlots = parseJson<string[]>(row.time_slots_json, ['09:00']);
    const timeSlot = String(input.details?.timeSlot || timeSlots[0] || '09:00');
    const netTotalUsd = adults * row.adult_net_usd + children * row.child_net_usd;

    const pricing = calculatePrice({
      netPriceUsd: netTotalUsd,
      category: 'activity',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.activity_id,
      currency,
      travelDate: input.travelDate,
    });

    const images = parseJson<string[]>(row.images_json, []);
    const itemId = `ci_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const availRef = `ACT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const mergedDetails = {
      ...(input.details ?? {}),
      ticketName: row.name,
      timeSlot,
      adults,
      children,
      adultNetUsd: row.adult_net_usd,
      childNetUsd: row.child_net_usd,
      tourType: row.tour_type,
      durationHours: row.duration_hours,
      meetingPoint: row.meeting_point,
    };

    db.prepare(
      `INSERT INTO cart_items (
        id, cart_id, category, supplier_id, supplier_product_ref, internal_product_id, rate_or_option_id,
        product_name, subtitle, image, destination_id, destination_name, travel_date, end_date, quantity,
        details_json, guests_json, unit_net_usd, net_price_usd, markup_usd, selling_price_usd, tax_usd,
        currency, cancellation_policy, is_refundable, cancellation_days, availability_ref, pricing_audit_json,
        booking_status, last_validated_at, created_at
      ) VALUES (?, ?, 'activity', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'in_cart', ?, ?)`
    ).run(
      itemId,
      cartId,
      row.supplier_id,
      row.supplier_activity_ref,
      row.activity_id,
      row.id,
      row.activity_name,
      `${row.name} · ${timeSlot} · ${adults} Adult(s)${children > 0 ? `, ${children} Child(ren)` : ''}`,
      images[0] ?? '',
      row.destination_id,
      row.dest_name,
      input.travelDate,
      totalPax,
      JSON.stringify(mergedDetails),
      JSON.stringify(input.guests ?? {}),
      row.adult_net_usd,
      pricing.netPriceUsd,
      pricing.markupUsd,
      pricing.sellingPriceUsd,
      pricing.taxUsd,
      currency,
      row.cancellation_policy,
      row.cancellation_days,
      availRef,
      JSON.stringify(pricing.appliedRules),
      now,
      now
    );
  }

  db.prepare('UPDATE carts SET updated_at = ?, currency = ? WHERE id = ?').run(now, currency, cartId);
  return buildCartView(cartId, currency);
}

export function updateCartItem(
  cartId: string,
  itemId: string,
  patch: { quantity?: number; travelDate?: string; endDate?: string; details?: Record<string, unknown>; guests?: Record<string, unknown> },
  currencyInput?: string
) {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM cart_items WHERE id = ? AND cart_id = ?')
    .get(itemId, cartId) as CartItemRow | undefined;
  if (!row) {
    throw Object.assign(new Error('Cart item not found.'), { status: 404 });
  }

  const currency = normalizeCurrency(currencyInput ?? row.currency);
  const currentDetails = parseJson<Record<string, unknown>>(row.details_json, {});
  const nextDetails = { ...currentDetails, ...(patch.details ?? {}) };
  const nextGuests = patch.guests ? { ...parseJson<Record<string, unknown>>(row.guests_json, {}), ...patch.guests } : parseJson<Record<string, unknown>>(row.guests_json, {});
  const nextTravelDate = patch.travelDate ?? row.travel_date;
  const nextEndDate = patch.endDate ?? row.end_date;
  let nextQuantity = patch.quantity ? Math.max(1, Math.min(20, Math.round(patch.quantity))) : row.quantity;
  let nextNetUsd = row.net_price_usd;
  let nextSubtitle = row.subtitle;

  if (row.category === 'hotel') {
    const nights = calculateNights(nextTravelDate, nextEndDate ?? nextTravelDate);
    nextDetails.nights = nights;
    nextDetails.rooms = nextQuantity;
    nextNetUsd = row.unit_net_usd * nights * nextQuantity;
    nextSubtitle = `${String(nextDetails.roomName ?? 'Room')} · ${String(nextDetails.boardBasis ?? 'Room Only')} · ${nights} night(s)`;
  } else if (row.category === 'transfer') {
    const tripType = nextDetails.tripType === 'return' ? 'return' : 'one_way';
    const passengers = Math.max(1, Number(nextDetails.passengers ?? 2));
    const tr = db.prepare('SELECT return_discount_pct, service_mode FROM transfers WHERE id = ?').get(row.rate_or_option_id) as
      | { return_discount_pct: number; service_mode: string }
      | undefined;
    const disc = tr?.return_discount_pct ?? 8;
    const base = tripType === 'return' ? row.unit_net_usd * 2 * (1 - disc / 100) : row.unit_net_usd;
    const mult = tr?.service_mode === 'shared' ? passengers : nextQuantity;
    nextNetUsd = base * mult;
    nextSubtitle = `${tr?.service_mode === 'private' ? 'Private' : 'Shared'} ${tripType === 'return' ? 'Return' : 'One-Way'} · ${String(nextDetails.pickupLocation ?? '')} → ${String(nextDetails.dropoffLocation ?? '')}`;
  } else {
    const adults = Math.max(1, Number(nextDetails.adults ?? nextQuantity));
    const children = Math.max(0, Number(nextDetails.children ?? 0));
    const adultNet = Number(nextDetails.adultNetUsd ?? row.unit_net_usd);
    const childNet = Number(nextDetails.childNetUsd ?? row.unit_net_usd * 0.6);
    nextQuantity = adults + children;
    nextNetUsd = adults * adultNet + children * childNet;
    nextSubtitle = `${String(nextDetails.ticketName ?? 'Standard Ticket')} · ${String(nextDetails.timeSlot ?? '09:00')} · ${adults} Adult(s)${children > 0 ? `, ${children} Child(ren)` : ''}`;
  }

  const pricing = calculatePrice({
    netPriceUsd: nextNetUsd,
    category: row.category,
    destinationId: row.destination_id,
    supplierId: row.supplier_id,
    productId: row.internal_product_id,
    currency,
    travelDate: nextTravelDate,
  });

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE cart_items SET
      quantity = ?, travel_date = ?, end_date = ?, subtitle = ?, details_json = ?, guests_json = ?,
      net_price_usd = ?, markup_usd = ?, selling_price_usd = ?, tax_usd = ?,
      pricing_audit_json = ?, last_validated_at = ?
     WHERE id = ? AND cart_id = ?`
  ).run(
    nextQuantity,
    nextTravelDate,
    nextEndDate,
    nextSubtitle,
    JSON.stringify(nextDetails),
    JSON.stringify(nextGuests),
    pricing.netPriceUsd,
    pricing.markupUsd,
    pricing.sellingPriceUsd,
    pricing.taxUsd,
    JSON.stringify(pricing.appliedRules),
    now,
    itemId,
    cartId
  );

  db.prepare('UPDATE carts SET updated_at = ? WHERE id = ?').run(now, cartId);
  return buildCartView(cartId, currency);
}

export function removeCartItem(cartId: string, itemId: string, currencyInput?: string) {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?').run(itemId, cartId);
  db.prepare('UPDATE carts SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), cartId);
  return buildCartView(cartId, currencyInput);
}

export function applyPromoToCart(cartId: string, code: string | null, currencyInput?: string) {
  const db = getDb();
  if (!code || !code.trim()) {
    db.prepare('UPDATE carts SET promo_code = NULL, updated_at = ? WHERE id = ?').run(new Date().toISOString(), cartId);
    return { cart: buildCartView(cartId, currencyInput), validation: { valid: true, message: 'Promo code removed.' } };
  }
  const cartView = buildCartView(cartId, currencyInput);
  if (!cartView) throw Object.assign(new Error('Cart not found.'), { status: 404 });

  const validation = evaluatePromoCode(
    code,
    cartView.items.map((i) => ({ category: i.category, sellingPriceUsd: i.sellingPriceUsd }))
  );
  if (validation.valid) {
    db.prepare('UPDATE carts SET promo_code = ?, updated_at = ? WHERE id = ?').run(
      validation.code,
      new Date().toISOString(),
      cartId
    );
  }
  return { cart: buildCartView(cartId, currencyInput), validation };
}

/**
 * Revalidates live supplier availability & pricing for every item in the cart.
 */
export async function revalidateCart(cartId: string, currencyInput?: string) {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM cart_items WHERE cart_id = ?').all(cartId) as unknown as CartItemRow[];
  const now = new Date().toISOString();
  const issues: Array<{ itemId: string; productName: string; issue: string; severity: 'error' | 'info' }> = [];

  for (const row of rows) {
    const adapter = getAdapterBySupplierId(row.supplier_id);
    if (!adapter?.revalidateAvailability) continue;

    const check = await adapter.revalidateAvailability({
      category: row.category,
      rateOrOptionId: row.rate_or_option_id,
      quantity: row.quantity,
      travelDate: row.travel_date,
      endDate: row.end_date ?? undefined,
    });

    if (!check.available) {
      db.prepare("UPDATE cart_items SET booking_status = 'unavailable', last_validated_at = ? WHERE id = ?").run(
        now,
        row.id
      );
      issues.push({
        itemId: row.id,
        productName: row.product_name,
        issue: check.message ?? 'Availability changed. Please remove or re-select.',
        severity: 'error',
      });
      continue;
    }

    const priceChanged = check.currentUnitNetUsd !== null && Math.abs(check.currentUnitNetUsd - row.unit_net_usd) > 0.01;
    if (priceChanged && check.currentUnitNetUsd !== null) {
      const details = parseJson<Record<string, unknown>>(row.details_json, {});
      let netTotal = check.currentUnitNetUsd * row.quantity;
      if (row.category === 'hotel') {
        const nights = Number(details.nights ?? 1);
        netTotal = check.currentUnitNetUsd * nights * row.quantity;
      }
      const repriced = calculatePrice({
        netPriceUsd: netTotal,
        category: row.category,
        destinationId: row.destination_id,
        supplierId: row.supplier_id,
        productId: row.internal_product_id,
        currency: normalizeCurrency(currencyInput ?? row.currency),
        travelDate: row.travel_date,
      });
      db.prepare(
        `UPDATE cart_items SET unit_net_usd = ?, net_price_usd = ?, markup_usd = ?, selling_price_usd = ?, tax_usd = ?,
          availability_ref = ?, booking_status = 'revalidated', last_validated_at = ?
         WHERE id = ?`
      ).run(
        check.currentUnitNetUsd,
        repriced.netPriceUsd,
        repriced.markupUsd,
        repriced.sellingPriceUsd,
        repriced.taxUsd,
        check.availabilityRef,
        now,
        row.id
      );
      issues.push({
        itemId: row.id,
        productName: row.product_name,
        issue: 'Supplier rate updated to latest live pricing.',
        severity: 'info',
      });
    } else {
      db.prepare(
        "UPDATE cart_items SET availability_ref = ?, booking_status = 'revalidated', last_validated_at = ? WHERE id = ?"
      ).run(check.availabilityRef, now, row.id);
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
    cart: buildCartView(cartId, currencyInput),
  };
}

export function saveCartEmailForRecovery(cartId: string, email: string) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare('UPDATE carts SET customer_email = ?, updated_at = ? WHERE id = ?').run(
    email.trim().toLowerCase(),
    now,
    cartId
  );
  return { saved: true };
}

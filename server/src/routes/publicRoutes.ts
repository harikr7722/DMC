import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, parseJson } from '../db/database.js';
import { asyncHandler } from '../middleware/auth.js';
import { getSupportedCurrencies, normalizeCurrency } from '../services/currencyService.js';
import { normalizeBoardBasis } from '../services/mappingEngine.js';
import { calculatePrice } from '../services/pricingEngine.js';
import { calculateNights, searchActivities, searchHotels, searchTransfers } from '../services/searchEngine.js';
import type { RoomOccupancyRequest } from '../services/suppliers/types.js';

const router = Router();

router.get('/currencies', (_req, res) => {
  res.json({ currencies: getSupportedCurrencies() });
});

router.get(
  '/home',
  asyncHandler((req, res) => {
    const db = getDb();
    const currency = normalizeCurrency(req.currency);

    const featuredDestinations = (
      db.prepare('SELECT * FROM destinations WHERE is_featured = 1 ORDER BY popularity_score DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      country: d.country,
      region: d.region,
      iataCode: d.iata_code,
      tagline: d.tagline,
      thumbnail: d.thumbnail,
      heroImage: d.hero_image,
      bestSeason: d.best_season,
      highlights: parseJson<string[]>(d.highlights_json as string, []),
    }));

    const popularHotelsRaw = db
      .prepare(
        `SELECT h.*, d.name AS dest_name, d.slug AS dest_slug,
                MIN(rr.net_price_usd) AS min_net_usd, rr.supplier_id AS min_supplier_id
         FROM hotels h
         JOIN destinations d ON d.id = h.destination_id
         JOIN room_rates rr ON rr.hotel_id = h.id
         WHERE h.is_popular = 1 AND h.status = 'active'
         GROUP BY h.id
         ORDER BY h.guest_rating DESC
         LIMIT 6`
      )
      .all() as Array<Record<string, unknown>>;

    const popularHotels = popularHotelsRaw.map((h) => {
      const price = calculatePrice({
        netPriceUsd: h.min_net_usd as number,
        category: 'hotel',
        destinationId: h.destination_id as string,
        supplierId: h.min_supplier_id as string,
        productId: h.id as string,
        currency,
      });
      return {
        id: h.id,
        slug: h.slug,
        name: h.name,
        destinationName: h.dest_name,
        destinationSlug: h.dest_slug,
        district: h.district,
        starRating: h.star_rating,
        guestRating: h.guest_rating,
        reviewCount: h.review_count,
        propertyType: h.property_type,
        badge: h.badge,
        image: parseJson<string[]>(h.images_json as string, [])[0] ?? '',
        priceFromDisplay: price.sellingPriceDisplay,
        currency,
      };
    });

    const popularActivitiesRaw = db
      .prepare(
        `SELECT a.*, d.name AS dest_name, d.slug AS dest_slug,
                MIN(t.adult_net_usd) AS min_adult_net
         FROM activities a
         JOIN destinations d ON d.id = a.destination_id
         JOIN activity_tickets t ON t.activity_id = a.id
         WHERE a.is_popular = 1 AND a.status = 'active'
         GROUP BY a.id
         ORDER BY a.rating DESC
         LIMIT 6`
      )
      .all() as Array<Record<string, unknown>>;

    const popularActivities = popularActivitiesRaw.map((a) => {
      const price = calculatePrice({
        netPriceUsd: a.min_adult_net as number,
        category: 'activity',
        destinationId: a.destination_id as string,
        supplierId: a.supplier_id as string,
        productId: a.id as string,
        currency,
      });
      return {
        id: a.id,
        slug: a.slug,
        name: a.name,
        destinationName: a.dest_name,
        destinationSlug: a.dest_slug,
        category: a.category,
        tourType: a.tour_type,
        durationHours: a.duration_hours,
        rating: a.rating,
        reviewCount: a.review_count,
        badge: a.badge,
        shortDescription: a.short_description,
        image: parseJson<string[]>(a.images_json as string, [])[0] ?? '',
        priceFromDisplay: price.sellingPriceDisplay,
        currency,
      };
    });

    const offers = db
      .prepare('SELECT * FROM special_offers WHERE is_active = 1')
      .all() as Array<Record<string, unknown>>;

    const recentlyViewed = db
      .prepare(
        `SELECT * FROM recently_viewed WHERE session_id = ? OR (? IS NOT NULL AND user_id = ?)
         ORDER BY viewed_at DESC LIMIT 6`
      )
      .all(req.cartSessionId, req.user?.id ?? null, req.user?.id ?? null) as Array<Record<string, unknown>>;

    const activePromos = db
      .prepare('SELECT code, title, description, discount_type, discount_value, min_spend_usd FROM promo_codes WHERE is_active = 1 LIMIT 4')
      .all();

    res.json({
      currency,
      featuredDestinations,
      popularHotels,
      popularActivities,
      offers: offers.map((o) => ({
        id: o.id,
        title: o.title,
        subtitle: o.subtitle,
        promoCode: o.promo_code,
        badge: o.badge,
        discountLabel: o.discount_label,
        image: o.image,
        ctaLabel: o.cta_label,
        ctaLink: o.cta_link,
      })),
      activePromos,
      recentlyViewed: recentlyViewed.map((rv) => ({
        id: rv.id,
        category: rv.category,
        productId: rv.product_id,
        title: rv.title,
        subtitle: rv.subtitle,
        image: rv.image,
        priceFromUsd: rv.price_from_usd,
        link: rv.link,
        viewedAt: rv.viewed_at,
      })),
    });
  })
);

router.get('/destinations', (req, res) => {
  const db = getDb();
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const region = typeof req.query.region === 'string' ? req.query.region.trim() : '';

  const clauses: string[] = [];
  const params: string[] = [];
  if (q) {
    clauses.push('(LOWER(name) LIKE ? OR LOWER(country) LIKE ? OR LOWER(iata_code) LIKE ? OR LOWER(tagline) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (region) {
    clauses.push('region = ?');
    params.push(region);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM destinations ${where} ORDER BY popularity_score DESC`)
    .all(...params) as Array<Record<string, unknown>>;

  const destinations = rows.map((d) => {
    const hotelCount = (db.prepare('SELECT COUNT(*) AS c FROM hotels WHERE destination_id = ?').get(d.id as string) as { c: number }).c;
    const transferCount = (db.prepare('SELECT COUNT(*) AS c FROM transfers WHERE destination_id = ?').get(d.id as string) as { c: number }).c;
    const activityCount = (db.prepare('SELECT COUNT(*) AS c FROM activities WHERE destination_id = ?').get(d.id as string) as { c: number }).c;
    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      country: d.country,
      region: d.region,
      iataCode: d.iata_code,
      tagline: d.tagline,
      description: d.description,
      thumbnail: d.thumbnail,
      heroImage: d.hero_image,
      bestSeason: d.best_season,
      currencyCode: d.currency_code,
      timezone: d.timezone,
      highlights: parseJson<string[]>(d.highlights_json as string, []),
      counts: { hotels: hotelCount, transfers: transferCount, activities: activityCount },
    };
  });

  res.json({ destinations });
});

router.post(
  '/recently-viewed',
  asyncHandler((req, res) => {
    const db = getDb();
    const { category, productId, title, subtitle, image, priceFromUsd, link } = req.body as Record<string, unknown>;
    if (!productId || !title) {
      res.json({ ok: false });
      return;
    }
    db.prepare('DELETE FROM recently_viewed WHERE session_id = ? AND category = ? AND product_id = ?').run(
      req.cartSessionId,
      String(category ?? 'hotel'),
      String(productId)
    );
    db.prepare(
      `INSERT INTO recently_viewed (id, session_id, user_id, category, product_id, title, subtitle, image, price_from_usd, link, viewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `rv_${crypto.randomUUID().slice(0, 10)}`,
      req.cartSessionId,
      req.user?.id ?? null,
      String(category ?? 'hotel'),
      String(productId),
      String(title),
      String(subtitle ?? ''),
      String(image ?? ''),
      Number(priceFromUsd ?? 0),
      String(link ?? '/'),
      new Date().toISOString()
    );
    res.json({ ok: true });
  })
);

function parseRoomsParam(raw: unknown): RoomOccupancyRequest[] {
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(raw) as RoomOccupancyRequest[];
      if (Array.isArray(arr) && arr.length > 0) {
        return arr.map((r) => ({
          adults: Math.max(1, Number(r.adults ?? 2)),
          children: Math.max(0, Number(r.children ?? 0)),
          childAges: Array.isArray(r.childAges) ? r.childAges.map((a) => Number(a)) : [],
        }));
      }
    } catch {
      // fall through
    }
  }
  return [{ adults: 2, children: 0, childAges: [] }];
}

// Unified Search: Hotels
router.get(
  '/search/hotels',
  asyncHandler(async (req, res) => {
    const defaultCheckIn = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const defaultCheckOut = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const destination = typeof req.query.destination === 'string' ? req.query.destination : '';
    const checkIn = typeof req.query.checkIn === 'string' && req.query.checkIn ? req.query.checkIn : defaultCheckIn;
    const checkOut = typeof req.query.checkOut === 'string' && req.query.checkOut ? req.query.checkOut : defaultCheckOut;
    const rooms = parseRoomsParam(req.query.rooms);
    const keyword = typeof req.query.q === 'string' ? req.query.q : undefined;

    const facilities =
      typeof req.query.facilities === 'string' && req.query.facilities.trim()
        ? req.query.facilities.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

    const data = await searchHotels(
      { destination, checkIn, checkOut, rooms, currency: req.currency, keyword },
      {
        minStars: req.query.minStars ? Number(req.query.minStars) : undefined,
        minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
        maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
        boardBasis: typeof req.query.boardBasis === 'string' && req.query.boardBasis ? req.query.boardBasis : undefined,
        refundableOnly: req.query.refundableOnly === 'true',
        facilities,
        sortBy: (req.query.sortBy as 'recommended' | 'price_asc' | 'price_desc' | 'rating_desc' | 'stars_desc') ?? 'recommended',
      }
    );
    res.json(data);
  })
);

// Hotel Details + Rooms + Rate Plans
router.get(
  '/hotels/:idOrSlug',
  asyncHandler((req, res) => {
    const db = getDb();
    const currency = normalizeCurrency(req.currency);
    const idOrSlug = String(req.params.idOrSlug);
    const checkIn =
      typeof req.query.checkIn === 'string' && req.query.checkIn
        ? req.query.checkIn
        : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const checkOut =
      typeof req.query.checkOut === 'string' && req.query.checkOut
        ? req.query.checkOut
        : new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const roomsRequested = Math.max(1, Number(req.query.roomsCount ?? 1));
    const nights = calculateNights(checkIn, checkOut);

    const hotel = db
      .prepare(
        `SELECT h.*, d.name AS dest_name, d.slug AS dest_slug, d.country AS dest_country
         FROM hotels h JOIN destinations d ON d.id = h.destination_id
         WHERE h.id = ? OR h.slug = ?`
      )
      .get(idOrSlug, idOrSlug) as Record<string, unknown> | undefined;

    if (!hotel) {
      res.status(404).json({ error: 'Hotel not found.' });
      return;
    }

    const roomRows = db
      .prepare('SELECT * FROM hotel_rooms WHERE hotel_id = ?')
      .all(hotel.id as string) as Array<Record<string, unknown>>;

    const rooms = roomRows.map((rm) => {
      const rateRows = db
        .prepare(
          `SELECT rr.*, s.name AS supplier_name, s.code AS supplier_code, s.type AS supplier_type
           FROM room_rates rr
           JOIN suppliers s ON s.id = rr.supplier_id
           WHERE rr.room_id = ? AND rr.rooms_available > 0
           ORDER BY rr.net_price_usd ASC`
        )
        .all(rm.id as string) as Array<Record<string, unknown>>;

      const rates = rateRows.map((rt) => {
        const stayPricing = calculatePrice({
          netPriceUsd: (rt.net_price_usd as number) * nights * roomsRequested,
          category: 'hotel',
          destinationId: hotel.destination_id as string,
          supplierId: rt.supplier_id as string,
          productId: hotel.id as string,
          currency,
          travelDate: checkIn,
        });
        const nightlyPricing = calculatePrice({
          netPriceUsd: rt.net_price_usd as number,
          category: 'hotel',
          destinationId: hotel.destination_id as string,
          supplierId: rt.supplier_id as string,
          productId: hotel.id as string,
          currency,
          travelDate: checkIn,
        });

        return {
          id: rt.id,
          ratePlanName: rt.rate_plan_name,
          boardBasis: normalizeBoardBasis(rt.board_basis as string),
          mealPlanDetail: rt.meal_plan_detail,
          isRefundable: Boolean(rt.is_refundable),
          cancellationDays: rt.cancellation_days,
          cancellationPolicy: rt.cancellation_policy,
          roomsAvailable: rt.rooms_available,
          promoTag: rt.promo_tag,
          supplierId: rt.supplier_id,
          supplierName: rt.supplier_name,
          supplierCode: rt.supplier_code,
          isDirectContract: Boolean(rt.is_direct_contract),
          nightlySellingDisplay: nightlyPricing.sellingPriceDisplay,
          staySellingDisplay: stayPricing.sellingPriceDisplay,
          stayTaxDisplay: stayPricing.taxDisplay,
          stayTotalDisplay: stayPricing.totalDisplay,
          currency,
        };
      });

      return {
        id: rm.id,
        name: rm.name,
        code: rm.code,
        description: rm.description,
        bedType: rm.bed_type,
        sizeSqm: rm.size_sqm,
        maxAdults: rm.max_adults,
        maxChildren: rm.max_children,
        maxOccupancy: rm.max_occupancy,
        viewType: rm.view_type,
        amenities: parseJson<string[]>(rm.amenities_json as string, []),
        images: parseJson<string[]>(rm.images_json as string, []),
        rates,
      };
    });

    res.json({
      hotel: {
        id: hotel.id,
        slug: hotel.slug,
        name: hotel.name,
        destinationId: hotel.destination_id,
        destinationName: hotel.dest_name,
        destinationSlug: hotel.dest_slug,
        country: hotel.dest_country,
        starRating: hotel.star_rating,
        guestRating: hotel.guest_rating,
        reviewCount: hotel.review_count,
        address: hotel.address,
        district: hotel.district,
        shortDescription: hotel.short_description,
        description: hotel.description,
        propertyType: hotel.property_type,
        checkInTime: hotel.check_in_time,
        checkOutTime: hotel.check_out_time,
        images: parseJson<string[]>(hotel.images_json as string, []),
        facilities: parseJson<string[]>(hotel.facilities_json as string, []),
        highlights: parseJson<string[]>(hotel.highlights_json as string, []),
        badge: hotel.badge,
      },
      stayParams: { checkIn, checkOut, nights, roomsRequested, currency },
      rooms,
    });
  })
);

// Unified Search: Transfers
router.get(
  '/search/transfers',
  asyncHandler(async (req, res) => {
    const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const data = await searchTransfers({
      destination: typeof req.query.destination === 'string' ? req.query.destination : '',
      transferType: (typeof req.query.transferType === 'string' ? req.query.transferType : '') as '' | 'airport' | 'hotel' | 'point_to_point' | 'intercity',
      serviceMode: (typeof req.query.serviceMode === 'string' ? req.query.serviceMode : '') as '' | 'private' | 'shared',
      tripType: req.query.tripType === 'return' ? 'return' : 'one_way',
      pickupLocation: typeof req.query.pickupLocation === 'string' ? req.query.pickupLocation : undefined,
      dropoffLocation: typeof req.query.dropoffLocation === 'string' ? req.query.dropoffLocation : undefined,
      pickupDate: typeof req.query.pickupDate === 'string' && req.query.pickupDate ? req.query.pickupDate : defaultDate,
      pickupTime: typeof req.query.pickupTime === 'string' && req.query.pickupTime ? req.query.pickupTime : '10:00',
      returnDate: typeof req.query.returnDate === 'string' ? req.query.returnDate : undefined,
      returnTime: typeof req.query.returnTime === 'string' ? req.query.returnTime : undefined,
      passengers: Math.max(1, Number(req.query.passengers ?? 2)),
      luggage: req.query.luggage ? Number(req.query.luggage) : undefined,
      currency: req.currency,
    });
    res.json(data);
  })
);

// Unified Search: Activities
router.get(
  '/search/activities',
  asyncHandler(async (req, res) => {
    const data = await searchActivities({
      destination: typeof req.query.destination === 'string' ? req.query.destination : '',
      date: typeof req.query.date === 'string' ? req.query.date : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      tourType: (typeof req.query.tourType === 'string' ? req.query.tourType : '') as '' | 'private' | 'shared' | 'ticket',
      adults: Math.max(1, Number(req.query.adults ?? 2)),
      children: Math.max(0, Number(req.query.children ?? 0)),
      keyword: typeof req.query.q === 'string' ? req.query.q : undefined,
      currency: req.currency,
    });
    res.json(data);
  })
);

// Activity Details + Ticket Categories + Time Slots
router.get(
  '/activities/:idOrSlug',
  asyncHandler((req, res) => {
    const db = getDb();
    const currency = normalizeCurrency(req.currency);
    const idOrSlug = String(req.params.idOrSlug);
    const date =
      typeof req.query.date === 'string' && req.query.date
        ? req.query.date
        : new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10);

    const row = db
      .prepare(
        `SELECT a.*, d.name AS dest_name, d.slug AS dest_slug, d.country AS dest_country, s.name AS supplier_name
         FROM activities a
         JOIN destinations d ON d.id = a.destination_id
         JOIN suppliers s ON s.id = a.supplier_id
         WHERE a.id = ? OR a.slug = ?`
      )
      .get(idOrSlug, idOrSlug) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }

    const ticketRows = db
      .prepare('SELECT * FROM activity_tickets WHERE activity_id = ? ORDER BY adult_net_usd ASC')
      .all(row.id as string) as Array<Record<string, unknown>>;

    const tickets = ticketRows.map((t) => {
      const adultPrice = calculatePrice({
        netPriceUsd: t.adult_net_usd as number,
        category: 'activity',
        destinationId: row.destination_id as string,
        supplierId: row.supplier_id as string,
        productId: row.id as string,
        currency,
        travelDate: date,
      });
      const childPrice = calculatePrice({
        netPriceUsd: t.child_net_usd as number,
        category: 'activity',
        destinationId: row.destination_id as string,
        supplierId: row.supplier_id as string,
        productId: row.id as string,
        currency,
        travelDate: date,
      });
      return {
        id: t.id,
        name: t.name,
        description: t.description,
        timeSlots: parseJson<string[]>(t.time_slots_json as string, ['09:00']),
        dailyCapacity: t.daily_capacity,
        adultSellingDisplay: adultPrice.sellingPriceDisplay,
        childSellingDisplay: childPrice.sellingPriceDisplay,
        adultSellingUsd: adultPrice.sellingPriceUsd,
        childSellingUsd: childPrice.sellingPriceUsd,
        currency,
        isDefault: Boolean(t.is_default),
      };
    });

    res.json({
      activity: {
        id: row.id,
        slug: row.slug,
        name: row.name,
        destinationId: row.destination_id,
        destinationName: row.dest_name,
        destinationSlug: row.dest_slug,
        country: row.dest_country,
        category: row.category,
        tourType: row.tour_type,
        durationHours: row.duration_hours,
        rating: row.rating,
        reviewCount: row.review_count,
        shortDescription: row.short_description,
        description: row.description,
        meetingPoint: row.meeting_point,
        images: parseJson<string[]>(row.images_json as string, []),
        inclusions: parseJson<string[]>(row.inclusions_json as string, []),
        exclusions: parseJson<string[]>(row.exclusions_json as string, []),
        highlights: parseJson<string[]>(row.highlights_json as string, []),
        childAgeMin: row.child_age_min,
        childAgeMax: row.child_age_max,
        ageRestriction: row.age_restriction,
        cancellationDays: row.cancellation_days,
        cancellationPolicy: row.cancellation_policy,
        instantConfirmation: Boolean(row.instant_confirmation),
        badge: row.badge,
        supplierId: row.supplier_id,
        supplierName: row.supplier_name,
      },
      selectedDate: date,
      tickets,
    });
  })
);

export default router;

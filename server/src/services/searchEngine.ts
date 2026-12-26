import crypto from 'node:crypto';
import { config, type SupportedCurrency } from '../config.js';
import { getDb, parseJson } from '../db/database.js';
import { normalizeCurrency } from './currencyService.js';
import { normalizeBoardBasis, resolveInternalProductId } from './mappingEngine.js';
import { calculatePrice } from './pricingEngine.js';
import { getRegisteredAdapters } from './suppliers/adapters.js';
import type {
  ActivitySearchParams,
  HotelSearchParams,
  RawSupplierHotelOffer,
  TransferSearchParams,
} from './suppliers/types.js';

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
  return Math.max(1, Math.min(30, Math.round((end - start) / (1000 * 60 * 60 * 24))));
}

export function resolveDestination(query: string): { id: string; slug: string; name: string; country: string; tax_rate: number } | null {
  const db = getDb();
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return null;
  const row = db
    .prepare(
      `SELECT id, slug, name, country, tax_rate FROM destinations
       WHERE LOWER(id) = ? OR LOWER(slug) = ? OR LOWER(name) = ? OR LOWER(iata_code) = ?
          OR LOWER(name) LIKE ? OR LOWER(country) LIKE ?
       ORDER BY popularity_score DESC LIMIT 1`
    )
    .get(cleaned, cleaned, cleaned, cleaned, `%${cleaned}%`, `%${cleaned}%`) as
    | { id: string; slug: string; name: string; country: string; tax_rate: number }
    | undefined;
  return row ?? null;
}

function getCached<T>(key: string): T | null {
  const db = getDb();
  const row = db
    .prepare('SELECT payload_json, expires_at FROM search_cache WHERE cache_key = ?')
    .get(key) as { payload_json: string; expires_at: number } | undefined;
  if (!row || row.expires_at < Date.now()) {
    return null;
  }
  return parseJson<T | null>(row.payload_json, null);
}

function setCache(key: string, category: string, payload: unknown): void {
  const db = getDb();
  const now = new Date().toISOString();
  const expiresAt = Date.now() + config.searchCacheTtlSeconds * 1000;
  db.prepare(
    `INSERT OR REPLACE INTO search_cache (cache_key, category, payload_json, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(key, category, JSON.stringify(payload), expiresAt, now);
}

export function invalidateSearchCache(): void {
  const db = getDb();
  db.exec('DELETE FROM search_cache;');
}

function makeCacheKey(prefix: string, params: unknown): string {
  const hash = crypto.createHash('sha256').update(JSON.stringify(params)).digest('hex').slice(0, 20);
  return `${prefix}:${hash}`;
}

export interface SearchHotelFilters {
  minStars?: number;
  maxPrice?: number;
  minPrice?: number;
  boardBasis?: string;
  refundableOnly?: boolean;
  facilities?: string[];
  sortBy?: 'recommended' | 'price_asc' | 'price_desc' | 'rating_desc' | 'stars_desc';
}

export async function searchHotels(params: HotelSearchParams, filters?: SearchHotelFilters) {
  const currency: SupportedCurrency = normalizeCurrency(params.currency);
  const nights = calculateNights(params.checkIn, params.checkOut);
  const roomCount = Math.max(1, params.rooms.length);
  const dest = resolveDestination(params.destination);

  const db = getDb();
  const targetDestinations = dest
    ? [dest]
    : (db
        .prepare('SELECT id, slug, name, country, tax_rate FROM destinations ORDER BY popularity_score DESC')
        .all() as Array<{ id: string; slug: string; name: string; country: string; tax_rate: number }>);

  const cacheKey = makeCacheKey('hotels', { dest: dest?.id ?? 'all', params, currency });
  let baseResults = getCached<{
    items: Array<Record<string, unknown>>;
    meta: {
      suppliersQueried: string[];
      rawOfferCount: number;
      deduplicatedCount: number;
      cacheHit: boolean;
      searchedAt: string;
    };
  }>(cacheKey);

  if (!baseResults) {
    const adapters = getRegisteredAdapters('hotel');
    const suppliersQueried = adapters.map((a) => a.name);

    // Trigger parallel supplier API requests across target destinations
    const allOffersNested = await Promise.all(
      targetDestinations.flatMap((d) =>
        adapters.map((adapter) => (adapter.searchHotels ? adapter.searchHotels(params, d.id) : Promise.resolve([])))
      )
    );
    const rawOffers: RawSupplierHotelOffer[] = allOffersNested.flat();

    // Map supplier IDs -> internal master hotel IDs and group
    const byHotel = new Map<string, { offers: RawSupplierHotelOffer[]; mappedCount: number }>();
    for (const offer of rawOffers) {
      const normalizedBoard = normalizeBoardBasis(offer.boardBasis);
      const mapping = resolveInternalProductId('hotel', offer.supplierId, offer.supplierHotelRef, offer.internalHotelId);
      const normalizedOffer: RawSupplierHotelOffer = {
        ...offer,
        internalHotelId: mapping.internalProductId,
        boardBasis: normalizedBoard,
      };
      const existing = byHotel.get(mapping.internalProductId) ?? { offers: [], mappedCount: 0 };
      existing.offers.push(normalizedOffer);
      if (mapping.mapped) existing.mappedCount += 1;
      byHotel.set(mapping.internalProductId, existing);
    }

    const items: Array<Record<string, unknown>> = [];
    for (const [hotelId, group] of byHotel.entries()) {
      const hotelRow = db
        .prepare(
          `SELECT h.*, d.name AS dest_name, d.slug AS dest_slug, d.country AS dest_country
           FROM hotels h JOIN destinations d ON d.id = h.destination_id
           WHERE h.id = ?`
        )
        .get(hotelId) as
        | {
            id: string;
            destination_id: string;
            slug: string;
            name: string;
            star_rating: number;
            guest_rating: number;
            review_count: number;
            address: string;
            district: string;
            short_description: string;
            property_type: string;
            images_json: string;
            facilities_json: string;
            highlights_json: string;
            is_popular: number;
            badge: string | null;
            dest_name: string;
            dest_slug: string;
            dest_country: string;
          }
        | undefined;
      if (!hotelRow) continue;

      if (params.keyword) {
        const kw = params.keyword.trim().toLowerCase();
        const hay = `${hotelRow.name} ${hotelRow.district} ${hotelRow.dest_name} ${hotelRow.short_description}`.toLowerCase();
        if (!hay.includes(kw)) continue;
      }

      // Deduplicate identical (roomId + boardBasis + isRefundable) choosing lowest net rate
      const dedupMap = new Map<string, RawSupplierHotelOffer>();
      for (const offer of group.offers) {
        const key = `${offer.internalRoomId}::${offer.boardBasis}::${offer.isRefundable ? 'R' : 'NR'}`;
        const prev = dedupMap.get(key);
        if (!prev || offer.netNightlyUsd < prev.netNightlyUsd) {
          dedupMap.set(key, offer);
        }
      }

      const uniqueOffers = Array.from(dedupMap.values());
      const pricedOffers = uniqueOffers.map((offer) => {
        const stayNetUsd = offer.netNightlyUsd * nights * roomCount;
        const pricing = calculatePrice({
          netPriceUsd: stayNetUsd,
          category: 'hotel',
          destinationId: hotelRow.destination_id,
          supplierId: offer.supplierId,
          productId: hotelRow.id,
          currency,
          travelDate: params.checkIn,
        });
        const nightlyPricing = calculatePrice({
          netPriceUsd: offer.netNightlyUsd,
          category: 'hotel',
          destinationId: hotelRow.destination_id,
          supplierId: offer.supplierId,
          productId: hotelRow.id,
          currency,
          travelDate: params.checkIn,
        });
        return {
          ...offer,
          stayPricing: pricing,
          nightlyPricing,
        };
      });

      pricedOffers.sort((a, b) => a.stayPricing.sellingPriceUsd - b.stayPricing.sellingPriceUsd);
      const bestOffer = pricedOffers[0];
      if (!bestOffer) continue;

      const uniqueSuppliers = Array.from(new Set(group.offers.map((o) => o.supplierName)));
      const availableBoards = Array.from(new Set(pricedOffers.map((o) => o.boardBasis)));
      const hasRefundable = pricedOffers.some((o) => o.isRefundable);

      items.push({
        id: hotelRow.id,
        slug: hotelRow.slug,
        name: hotelRow.name,
        destinationId: hotelRow.destination_id,
        destinationName: hotelRow.dest_name,
        destinationSlug: hotelRow.dest_slug,
        country: hotelRow.dest_country,
        starRating: hotelRow.star_rating,
        guestRating: hotelRow.guest_rating,
        reviewCount: hotelRow.review_count,
        address: hotelRow.address,
        district: hotelRow.district,
        propertyType: hotelRow.property_type,
        shortDescription: hotelRow.short_description,
        images: parseJson<string[]>(hotelRow.images_json, []),
        facilities: parseJson<string[]>(hotelRow.facilities_json, []),
        highlights: parseJson<string[]>(hotelRow.highlights_json, []),
        badge: hotelRow.badge,
        isPopular: Boolean(hotelRow.is_popular),
        nights,
        roomsRequested: roomCount,
        currency,
        lowestNightlyDisplay: bestOffer.nightlyPricing.sellingPriceDisplay,
        lowestStaySellingDisplay: bestOffer.stayPricing.sellingPriceDisplay,
        lowestStayTotalDisplay: bestOffer.stayPricing.totalDisplay,
        lowestStayTaxDisplay: bestOffer.stayPricing.taxDisplay,
        lowestStaySellingUsd: bestOffer.stayPricing.sellingPriceUsd,
        boardBasisSample: bestOffer.boardBasis,
        availableBoards,
        hasRefundable,
        isDirectContract: bestOffer.supplierType === 'direct',
        bestSupplierName: bestOffer.supplierName,
        bestRateId: bestOffer.rateId,
        cancellationPolicy: bestOffer.cancellationPolicy,
        suppliersCompared: uniqueSuppliers.length,
        supplierNames: uniqueSuppliers,
        offersCount: pricedOffers.length,
        rawOffersMatched: group.offers.length,
        roomsLeft: bestOffer.roomsAvailable,
      });
    }

    baseResults = {
      items,
      meta: {
        suppliersQueried,
        rawOfferCount: rawOffers.length,
        deduplicatedCount: items.length,
        cacheHit: false,
        searchedAt: new Date().toISOString(),
      },
    };
    setCache(cacheKey, 'hotel', baseResults);
  } else {
    baseResults = {
      ...baseResults,
      meta: { ...baseResults.meta, cacheHit: true },
    };
  }

  // Apply dynamic filters and sorting
  let filtered = [...baseResults.items];
  if (filters?.minStars) {
    filtered = filtered.filter((h) => (h.starRating as number) >= filters.minStars!);
  }
  if (filters?.minPrice !== undefined) {
    filtered = filtered.filter((h) => (h.lowestNightlyDisplay as number) >= filters.minPrice!);
  }
  if (filters?.maxPrice !== undefined) {
    filtered = filtered.filter((h) => (h.lowestNightlyDisplay as number) <= filters.maxPrice!);
  }
  if (filters?.boardBasis) {
    const bb = filters.boardBasis.toLowerCase();
    filtered = filtered.filter((h) =>
      (h.availableBoards as string[]).some((b) => b.toLowerCase() === bb)
    );
  }
  if (filters?.refundableOnly) {
    filtered = filtered.filter((h) => Boolean(h.hasRefundable));
  }
  if (filters?.facilities && filters.facilities.length > 0) {
    filtered = filtered.filter((h) => {
      const fac = (h.facilities as string[]).map((f) => f.toLowerCase());
      return filters.facilities!.every((req) => fac.some((f) => f.includes(req.toLowerCase())));
    });
  }

  switch (filters?.sortBy) {
    case 'price_asc':
      filtered.sort((a, b) => (a.lowestStaySellingUsd as number) - (b.lowestStaySellingUsd as number));
      break;
    case 'price_desc':
      filtered.sort((a, b) => (b.lowestStaySellingUsd as number) - (a.lowestStaySellingUsd as number));
      break;
    case 'rating_desc':
      filtered.sort((a, b) => (b.guestRating as number) - (a.guestRating as number));
      break;
    case 'stars_desc':
      filtered.sort((a, b) => (b.starRating as number) - (a.starRating as number));
      break;
    default:
      filtered.sort((a, b) => {
        const scoreA = (a.isPopular ? 2 : 0) + (a.guestRating as number);
        const scoreB = (b.isPopular ? 2 : 0) + (b.guestRating as number);
        return scoreB - scoreA;
      });
  }

  return {
    destination: dest,
    searchParams: { ...params, nights, roomCount, currency },
    results: filtered,
    totalCount: filtered.length,
    meta: baseResults.meta,
  };
}

export async function searchTransfers(params: TransferSearchParams) {
  const currency: SupportedCurrency = normalizeCurrency(params.currency);
  const dest = resolveDestination(params.destination);
  const db = getDb();
  const targetDestinations = dest
    ? [dest]
    : (db
        .prepare('SELECT id, slug, name, country, tax_rate FROM destinations ORDER BY popularity_score DESC')
        .all() as Array<{ id: string; slug: string; name: string; country: string; tax_rate: number }>);

  const adapters = getRegisteredAdapters('transfer');
  const offersNested = await Promise.all(
    targetDestinations.flatMap((d) =>
      adapters.map((adapter) => (adapter.searchTransfers ? adapter.searchTransfers(params, d.id) : Promise.resolve([])))
    )
  );
  const rawOffers = offersNested.flat();

  const results: Array<Record<string, unknown>> = [];
  for (const offer of rawOffers) {
    const row = db
      .prepare(
        `SELECT t.*, d.name AS dest_name, d.slug AS dest_slug, d.country AS dest_country
         FROM transfers t JOIN destinations d ON d.id = t.destination_id
         WHERE t.id = ?`
      )
      .get(offer.transferId) as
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
          distance_km: number;
          max_passengers: number;
          max_luggage: number;
          net_price_usd: number;
          return_discount_pct: number;
          image: string;
          features_json: string;
          cancellation_days: number;
          cancellation_policy: string;
          is_direct_contract: number;
          dest_name: string;
          dest_slug: string;
          dest_country: string;
        }
      | undefined;
    if (!row) continue;

    if (params.pickupLocation) {
      const q = params.pickupLocation.toLowerCase();
      if (!row.pickup_location.toLowerCase().includes(q) && !row.dest_name.toLowerCase().includes(q)) {
        // Soft filter — keep destination airport matches
      }
    }

    const baseNetUsd =
      params.tripType === 'return'
        ? offer.netOneWayUsd * 2 * (1 - offer.returnDiscountPct / 100)
        : offer.netOneWayUsd;

    const perPassengerMultiplier =
      row.service_mode === 'shared' ? Math.max(1, params.passengers) : 1;

    const pricing = calculatePrice({
      netPriceUsd: baseNetUsd * perPassengerMultiplier,
      category: 'transfer',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.id,
      currency,
      travelDate: params.pickupDate,
    });

    results.push({
      id: row.id,
      name: row.name,
      destinationId: row.destination_id,
      destinationName: row.dest_name,
      destinationSlug: row.dest_slug,
      country: row.dest_country,
      transferType: row.transfer_type,
      serviceMode: row.service_mode,
      vehicleCategory: row.vehicle_category,
      vehicleModel: row.vehicle_model,
      pickupLocation: params.pickupLocation || row.pickup_location,
      dropoffLocation: params.dropoffLocation || row.dropoff_location,
      defaultPickup: row.pickup_location,
      defaultDropoff: row.dropoff_location,
      durationMinutes: row.duration_minutes,
      distanceKm: row.distance_km,
      maxPassengers: row.max_passengers,
      maxLuggage: row.max_luggage,
      image: row.image,
      features: parseJson<string[]>(row.features_json, []),
      tripType: params.tripType,
      returnDiscountPct: row.return_discount_pct,
      cancellationDays: row.cancellation_days,
      cancellationPolicy: row.cancellation_policy,
      supplierId: offer.supplierId,
      supplierName: offer.supplierName,
      supplierVehicleRef: offer.supplierVehicleRef,
      isDirectContract: Boolean(row.is_direct_contract),
      availabilityRef: offer.availabilityRef,
      currency,
      sellingPriceDisplay: pricing.sellingPriceDisplay,
      taxDisplay: pricing.taxDisplay,
      totalDisplay: pricing.totalDisplay,
      sellingPriceUsd: pricing.sellingPriceUsd,
      pricingUnitLabel: row.service_mode === 'shared' ? `for ${params.passengers} guest(s)` : 'per vehicle',
    });
  }

  results.sort((a, b) => (a.sellingPriceUsd as number) - (b.sellingPriceUsd as number));

  return {
    destination: dest,
    searchParams: { ...params, currency },
    results,
    totalCount: results.length,
    meta: {
      suppliersQueried: adapters.map((a) => a.name),
      searchedAt: new Date().toISOString(),
    },
  };
}

export async function searchActivities(params: ActivitySearchParams) {
  const currency: SupportedCurrency = normalizeCurrency(params.currency);
  const dest = resolveDestination(params.destination);
  const db = getDb();
  const targetDestinations = dest
    ? [dest]
    : (db
        .prepare('SELECT id, slug, name, country, tax_rate FROM destinations ORDER BY popularity_score DESC')
        .all() as Array<{ id: string; slug: string; name: string; country: string; tax_rate: number }>);

  const adapters = getRegisteredAdapters('activity');
  const offersNested = await Promise.all(
    targetDestinations.flatMap((d) =>
      adapters.map((adapter) => (adapter.searchActivities ? adapter.searchActivities(params, d.id) : Promise.resolve([])))
    )
  );
  const rawOffers = offersNested.flat();

  const results: Array<Record<string, unknown>> = [];
  for (const offer of rawOffers) {
    const row = db
      .prepare(
        `SELECT a.*, d.name AS dest_name, d.slug AS dest_slug, d.country AS dest_country
         FROM activities a JOIN destinations d ON d.id = a.destination_id
         WHERE a.id = ?`
      )
      .get(offer.activityId) as
      | {
          id: string;
          destination_id: string;
          supplier_id: string;
          supplier_activity_ref: string;
          slug: string;
          name: string;
          category: string;
          tour_type: string;
          duration_hours: number;
          rating: number;
          review_count: number;
          short_description: string;
          meeting_point: string;
          images_json: string;
          inclusions_json: string;
          child_age_min: number;
          child_age_max: number;
          age_restriction: string;
          cancellation_days: number;
          cancellation_policy: string;
          instant_confirmation: number;
          is_popular: number;
          badge: string | null;
          dest_name: string;
          dest_slug: string;
          dest_country: string;
        }
      | undefined;
    if (!row) continue;

    if (params.category && row.category.toLowerCase() !== params.category.toLowerCase()) continue;
    if (params.tourType && row.tour_type !== params.tourType) continue;
    if (params.keyword) {
      const kw = params.keyword.toLowerCase();
      const hay = `${row.name} ${row.category} ${row.short_description} ${row.dest_name}`.toLowerCase();
      if (!hay.includes(kw)) continue;
    }

    const adultPricing = calculatePrice({
      netPriceUsd: offer.adultNetUsd,
      category: 'activity',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.id,
      currency,
      travelDate: params.date,
    });

    const childPricing = calculatePrice({
      netPriceUsd: offer.childNetUsd,
      category: 'activity',
      destinationId: row.destination_id,
      supplierId: row.supplier_id,
      productId: row.id,
      currency,
      travelDate: params.date,
    });

    results.push({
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
      meetingPoint: row.meeting_point,
      images: parseJson<string[]>(row.images_json, []),
      inclusions: parseJson<string[]>(row.inclusions_json, []),
      childAgeMin: row.child_age_min,
      childAgeMax: row.child_age_max,
      ageRestriction: row.age_restriction,
      cancellationDays: row.cancellation_days,
      cancellationPolicy: row.cancellation_policy,
      instantConfirmation: Boolean(row.instant_confirmation),
      isPopular: Boolean(row.is_popular),
      badge: row.badge,
      supplierId: offer.supplierId,
      supplierName: offer.supplierName,
      supplierType: offer.supplierType,
      currency,
      adultPriceDisplay: adultPricing.sellingPriceDisplay,
      childPriceDisplay: childPricing.sellingPriceDisplay,
      adultPriceUsd: adultPricing.sellingPriceUsd,
    });
  }

  results.sort((a, b) => {
    const scoreA = (a.isPopular ? 1.5 : 0) + (a.rating as number);
    const scoreB = (b.isPopular ? 1.5 : 0) + (b.rating as number);
    return scoreB - scoreA;
  });

  return {
    destination: dest,
    searchParams: { ...params, currency },
    results,
    totalCount: results.length,
    meta: {
      suppliersQueried: adapters.map((a) => a.name),
      searchedAt: new Date().toISOString(),
    },
  };
}

import crypto from 'node:crypto';
import { getDb } from '../../db/database.js';
import type { ProductCategory } from '../pricingEngine.js';
import type {
  ActivitySearchParams,
  HotelSearchParams,
  ISupplierAdapter,
  RawSupplierActivityOffer,
  RawSupplierHotelOffer,
  RawSupplierTransferOffer,
  TransferSearchParams,
} from './types.js';

function makeAvailabilityRef(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

interface SupplierRow {
  id: string;
  code: string;
  name: string;
  type: 'direct' | 'third_party';
  adapter_key: string;
  avg_latency_ms: number;
  status: string;
}

function getSupplierRow(code: string): SupplierRow | undefined {
  const db = getDb();
  return db
    .prepare("SELECT id, code, name, type, adapter_key, avg_latency_ms, status FROM suppliers WHERE code = ? AND status = 'active'")
    .get(code) as SupplierRow | undefined;
}

/**
 * Creates a DB-backed Supplier Adapter for a given supplier code.
 * Adding a new external supplier API (HTTP/XML/JSON) only requires registering
 * a new adapter implementation implementing ISupplierAdapter — the core Search,
 * Mapping, Pricing, Cart, and Booking engines remain untouched.
 */
function buildSqlBackedSupplierAdapter(
  supplierCode: string,
  displayName: string,
  type: 'direct' | 'third_party',
  categories: ProductCategory[],
  rateJitterLabel?: string
): ISupplierAdapter {
  const adapter: ISupplierAdapter = {
    code: supplierCode,
    name: displayName,
    type,
    categories,

    async searchHotels(params: HotelSearchParams, destinationId: string): Promise<RawSupplierHotelOffer[]> {
      if (!categories.includes('hotel')) return [];
      const sup = getSupplierRow(supplierCode);
      if (!sup) return [];
      const db = getDb();
      const totalRequestedRooms = Math.max(1, params.rooms.length);
      const maxAdultsInRoom = Math.max(...params.rooms.map((r) => r.adults), 1);
      const maxTotalInRoom = Math.max(...params.rooms.map((r) => r.adults + r.children), 1);

      const rows = db
        .prepare(
          `SELECT rr.*, hr.max_adults, hr.max_occupancy
           FROM room_rates rr
           JOIN hotels h ON h.id = rr.hotel_id
           JOIN hotel_rooms hr ON hr.id = rr.room_id
           WHERE h.destination_id = ?
             AND h.status = 'active'
             AND rr.supplier_id = ?
             AND rr.rooms_available >= ?
             AND hr.max_adults >= ?
             AND hr.max_occupancy >= ?`
        )
        .all(destinationId, sup.id, totalRequestedRooms, maxAdultsInRoom, maxTotalInRoom) as Array<{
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
        promo_tag: string | null;
      }>;

      // Subtle simulated API timing variance (non-blocking)
      const latency = Math.max(15, Math.min(80, Math.round(sup.avg_latency_ms * 0.2)));
      await new Promise((res) => setTimeout(res, latency));

      return rows.map((r) => ({
        supplierId: sup.id,
        supplierCode: sup.code,
        supplierName: sup.name,
        supplierType: sup.type,
        supplierHotelRef: r.supplier_hotel_ref,
        supplierRoomRef: r.supplier_room_ref,
        internalHotelId: r.hotel_id,
        internalRoomId: r.room_id,
        rateId: r.id,
        ratePlanName: rateJitterLabel ? `${r.rate_plan_name}` : r.rate_plan_name,
        boardBasis: r.board_basis,
        mealPlanDetail: r.meal_plan_detail,
        isRefundable: Boolean(r.is_refundable),
        cancellationDays: r.cancellation_days,
        cancellationPolicy: r.cancellation_policy,
        netNightlyUsd: r.net_price_usd,
        roomsAvailable: r.rooms_available,
        promoTag: r.promo_tag,
        availabilityRef: makeAvailabilityRef(sup.code),
        latencyMs: sup.avg_latency_ms,
      }));
    },

    async searchTransfers(params: TransferSearchParams, destinationId: string): Promise<RawSupplierTransferOffer[]> {
      if (!categories.includes('transfer')) return [];
      const sup = getSupplierRow(supplierCode);
      if (!sup) return [];
      const db = getDb();

      const clauses = ['destination_id = ?', 'supplier_id = ?', "status = 'active'", 'max_passengers >= ?'];
      const bindings: Array<string | number> = [destinationId, sup.id, Math.max(1, params.passengers)];

      if (params.luggage && params.luggage > 0) {
        clauses.push('max_luggage >= ?');
        bindings.push(params.luggage);
      }
      if (params.transferType) {
        clauses.push('transfer_type = ?');
        bindings.push(params.transferType);
      }
      if (params.serviceMode) {
        clauses.push('service_mode = ?');
        bindings.push(params.serviceMode);
      }

      const rows = db
        .prepare(`SELECT id, supplier_vehicle_ref, net_price_usd, return_discount_pct FROM transfers WHERE ${clauses.join(' AND ')}`)
        .all(...bindings) as Array<{
        id: string;
        supplier_vehicle_ref: string;
        net_price_usd: number;
        return_discount_pct: number;
      }>;

      return rows.map((r) => ({
        supplierId: sup.id,
        supplierCode: sup.code,
        supplierName: sup.name,
        supplierType: sup.type,
        transferId: r.id,
        supplierVehicleRef: r.supplier_vehicle_ref,
        netOneWayUsd: r.net_price_usd,
        returnDiscountPct: r.return_discount_pct,
        availabilityRef: makeAvailabilityRef(sup.code),
        latencyMs: sup.avg_latency_ms,
      }));
    },

    async searchActivities(_params: ActivitySearchParams, destinationId: string): Promise<RawSupplierActivityOffer[]> {
      if (!categories.includes('activity')) return [];
      const sup = getSupplierRow(supplierCode);
      if (!sup) return [];
      const db = getDb();

      const rows = db
        .prepare(
          `SELECT a.id, a.supplier_activity_ref,
                  COALESCE(MIN(t.adult_net_usd), 50) AS adult_net_usd,
                  COALESCE(MIN(t.child_net_usd), 25) AS child_net_usd
           FROM activities a
           LEFT JOIN activity_tickets t ON t.activity_id = a.id
           WHERE a.destination_id = ? AND a.supplier_id = ? AND a.status = 'active'
           GROUP BY a.id`
        )
        .all(destinationId, sup.id) as Array<{
        id: string;
        supplier_activity_ref: string;
        adult_net_usd: number;
        child_net_usd: number;
      }>;

      return rows.map((r) => ({
        supplierId: sup.id,
        supplierCode: sup.code,
        supplierName: sup.name,
        supplierType: sup.type,
        activityId: r.id,
        supplierActivityRef: r.supplier_activity_ref,
        adultNetUsd: r.adult_net_usd,
        childNetUsd: r.child_net_usd,
        availabilityRef: makeAvailabilityRef(sup.code),
        latencyMs: sup.avg_latency_ms,
      }));
    },

    async revalidateAvailability(params) {
      const db = getDb();
      if (params.category === 'hotel') {
        const rate = db
          .prepare('SELECT net_price_usd, rooms_available FROM room_rates WHERE id = ?')
          .get(params.rateOrOptionId) as { net_price_usd: number; rooms_available: number } | undefined;
        if (!rate) {
          return { available: false, currentUnitNetUsd: null, availabilityRef: '', message: 'Rate plan is no longer available.' };
        }
        if (rate.rooms_available < params.quantity) {
          return {
            available: false,
            currentUnitNetUsd: rate.net_price_usd,
            availabilityRef: '',
            message: `Only ${rate.rooms_available} room(s) remaining at this rate.`,
          };
        }
        return {
          available: true,
          currentUnitNetUsd: rate.net_price_usd,
          availabilityRef: makeAvailabilityRef(`${supplierCode}-RV`),
        };
      }
      if (params.category === 'transfer') {
        const tr = db
          .prepare("SELECT net_price_usd, status FROM transfers WHERE id = ?")
          .get(params.rateOrOptionId) as { net_price_usd: number; status: string } | undefined;
        if (!tr || tr.status !== 'active') {
          return { available: false, currentUnitNetUsd: null, availabilityRef: '', message: 'Transfer vehicle is unavailable.' };
        }
        return {
          available: true,
          currentUnitNetUsd: tr.net_price_usd,
          availabilityRef: makeAvailabilityRef(`${supplierCode}-RV`),
        };
      }
      const ticket = db
        .prepare('SELECT adult_net_usd, daily_capacity FROM activity_tickets WHERE id = ?')
        .get(params.rateOrOptionId) as { adult_net_usd: number; daily_capacity: number } | undefined;
      if (!ticket || ticket.daily_capacity < params.quantity) {
        return { available: false, currentUnitNetUsd: null, availabilityRef: '', message: 'Selected ticket slot is sold out.' };
      }
      return {
        available: true,
        currentUnitNetUsd: ticket.adult_net_usd,
        availabilityRef: makeAvailabilityRef(`${supplierCode}-RV`),
      };
    },
  };

  return adapter;
}

const SUPPLIER_ADAPTERS: ISupplierAdapter[] = [
  buildSqlBackedSupplierAdapter('SOLARA_DIR', 'Solara Direct Contracting', 'direct', ['hotel', 'transfer', 'activity']),
  buildSqlBackedSupplierAdapter('BEDBANK_A', 'BedBank Alpha API', 'third_party', ['hotel'], 'Alpha'),
  buildSqlBackedSupplierAdapter('GLOBBEDS_B', 'GlobalBeds Beta Feed', 'third_party', ['hotel'], 'Beta'),
  buildSqlBackedSupplierAdapter('RIDECONN', 'RideConnect Transfers API', 'third_party', ['transfer']),
  buildSqlBackedSupplierAdapter('EXPHUB', 'ExperienceHub Attractions API', 'third_party', ['activity']),
];

export function getRegisteredAdapters(category?: ProductCategory): ISupplierAdapter[] {
  if (!category) return SUPPLIER_ADAPTERS;
  return SUPPLIER_ADAPTERS.filter((a) => a.categories.includes(category));
}

export function getAdapterBySupplierId(supplierId: string): ISupplierAdapter | undefined {
  const db = getDb();
  const row = db.prepare('SELECT code FROM suppliers WHERE id = ?').get(supplierId) as { code: string } | undefined;
  if (!row) return undefined;
  return SUPPLIER_ADAPTERS.find((a) => a.code === row.code);
}

import type { ProductCategory } from '../pricingEngine.js';

export interface RoomOccupancyRequest {
  adults: number;
  children: number;
  childAges: number[];
}

export interface HotelSearchParams {
  destination: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomOccupancyRequest[];
  currency: string;
  keyword?: string;
}

export interface TransferSearchParams {
  destination: string;
  transferType?: 'airport' | 'hotel' | 'point_to_point' | 'intercity' | '';
  serviceMode?: 'private' | 'shared' | '';
  tripType: 'one_way' | 'return';
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupDate: string;
  pickupTime: string;
  returnDate?: string;
  returnTime?: string;
  passengers: number;
  luggage?: number;
  currency: string;
}

export interface ActivitySearchParams {
  destination: string;
  date?: string;
  category?: string;
  tourType?: 'private' | 'shared' | 'ticket' | '';
  adults: number;
  children: number;
  keyword?: string;
  currency: string;
}

export interface RawSupplierHotelOffer {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  supplierType: 'direct' | 'third_party';
  supplierHotelRef: string;
  supplierRoomRef: string;
  internalHotelId: string;
  internalRoomId: string;
  rateId: string;
  ratePlanName: string;
  boardBasis: string;
  mealPlanDetail: string;
  isRefundable: boolean;
  cancellationDays: number;
  cancellationPolicy: string;
  netNightlyUsd: number;
  roomsAvailable: number;
  promoTag: string | null;
  availabilityRef: string;
  latencyMs: number;
}

export interface RawSupplierTransferOffer {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  supplierType: 'direct' | 'third_party';
  transferId: string;
  supplierVehicleRef: string;
  netOneWayUsd: number;
  returnDiscountPct: number;
  availabilityRef: string;
  latencyMs: number;
}

export interface RawSupplierActivityOffer {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  supplierType: 'direct' | 'third_party';
  activityId: string;
  supplierActivityRef: string;
  adultNetUsd: number;
  childNetUsd: number;
  availabilityRef: string;
  latencyMs: number;
}

export interface ISupplierAdapter {
  code: string;
  name: string;
  type: 'direct' | 'third_party';
  categories: ProductCategory[];
  searchHotels?(params: HotelSearchParams, destinationId: string): Promise<RawSupplierHotelOffer[]>;
  searchTransfers?(params: TransferSearchParams, destinationId: string): Promise<RawSupplierTransferOffer[]>;
  searchActivities?(params: ActivitySearchParams, destinationId: string): Promise<RawSupplierActivityOffer[]>;
  revalidateAvailability?(params: {
    category: ProductCategory;
    rateOrOptionId: string;
    quantity: number;
    travelDate: string;
    endDate?: string;
  }): Promise<{ available: boolean; currentUnitNetUsd: number | null; availabilityRef: string; message?: string }>;
}

export type ProductCategory = 'hotel' | 'transfer' | 'activity';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  nationality: string | null;
  passportNumber: string | null;
  preferredCurrency: string;
  role: 'customer' | 'admin' | 'agent';
  loyaltyPoints: number;
  createdAt: string;
}

export interface CurrencyOption {
  code: string;
  symbol: string;
  rateFromUsd: number;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string;
  iataCode: string;
  tagline: string;
  description?: string;
  thumbnail: string;
  heroImage: string;
  bestSeason: string;
  highlights: string[];
  counts?: { hotels: number; transfers: number; activities: number };
}

export interface RoomOccupancy {
  adults: number;
  children: number;
  childAges: number[];
}

export interface HotelSearchItem {
  id: string;
  slug: string;
  name: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  country: string;
  starRating: number;
  guestRating: number;
  reviewCount: number;
  address: string;
  district: string;
  propertyType: string;
  shortDescription: string;
  images: string[];
  facilities: string[];
  highlights: string[];
  badge: string | null;
  nights: number;
  roomsRequested: number;
  currency: string;
  lowestNightlyDisplay: number;
  lowestStaySellingDisplay: number;
  lowestStayTotalDisplay: number;
  lowestStayTaxDisplay: number;
  boardBasisSample: string;
  availableBoards: string[];
  hasRefundable: boolean;
  isDirectContract: boolean;
  bestSupplierName: string;
  bestRateId: string;
  cancellationPolicy: string;
  suppliersCompared: number;
  supplierNames: string[];
  offersCount: number;
  roomsLeft: number;
}

export interface RoomRate {
  id: string;
  ratePlanName: string;
  boardBasis: string;
  mealPlanDetail: string;
  isRefundable: boolean;
  cancellationDays: number;
  cancellationPolicy: string;
  roomsAvailable: number;
  promoTag: string | null;
  supplierId: string;
  supplierName: string;
  isDirectContract: boolean;
  nightlySellingDisplay: number;
  staySellingDisplay: number;
  stayTaxDisplay: number;
  stayTotalDisplay: number;
  currency: string;
}

export interface HotelRoom {
  id: string;
  name: string;
  code: string;
  description: string;
  bedType: string;
  sizeSqm: number;
  maxAdults: number;
  maxChildren: number;
  maxOccupancy: number;
  viewType: string;
  amenities: string[];
  images: string[];
  rates: RoomRate[];
}

export interface TransferItem {
  id: string;
  name: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  country: string;
  transferType: string;
  serviceMode: 'private' | 'shared';
  vehicleCategory: string;
  vehicleModel: string;
  pickupLocation: string;
  dropoffLocation: string;
  durationMinutes: number;
  distanceKm: number;
  maxPassengers: number;
  maxLuggage: number;
  image: string;
  features: string[];
  tripType: 'one_way' | 'return';
  returnDiscountPct: number;
  cancellationDays: number;
  cancellationPolicy: string;
  supplierName: string;
  isDirectContract: boolean;
  currency: string;
  sellingPriceDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  pricingUnitLabel: string;
}

export interface ActivityItem {
  id: string;
  slug: string;
  name: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  country: string;
  category: string;
  tourType: 'private' | 'shared' | 'ticket';
  durationHours: number;
  rating: number;
  reviewCount: number;
  shortDescription: string;
  description?: string;
  meetingPoint: string;
  images: string[];
  inclusions: string[];
  exclusions?: string[];
  highlights?: string[];
  childAgeMin: number;
  childAgeMax: number;
  ageRestriction: string;
  cancellationDays: number;
  cancellationPolicy: string;
  instantConfirmation: boolean;
  badge: string | null;
  supplierName: string;
  currency: string;
  adultPriceDisplay?: number;
  childPriceDisplay?: number;
  priceFromDisplay?: number;
}

export interface ActivityTicket {
  id: string;
  name: string;
  description: string;
  timeSlots: string[];
  dailyCapacity: number;
  adultSellingDisplay: number;
  childSellingDisplay: number;
  currency: string;
  isDefault: boolean;
}

export interface CartItem {
  id: string;
  category: ProductCategory;
  supplierId: string;
  supplierName: string;
  supplierProductRef: string;
  internalProductId: string;
  rateOrOptionId: string;
  productName: string;
  subtitle: string;
  image: string;
  destinationName: string;
  travelDate: string;
  endDate: string | null;
  quantity: number;
  details: Record<string, unknown>;
  guests: Record<string, unknown>;
  sellingPriceDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  currency: string;
  cancellationPolicy: string;
  isRefundable: boolean;
  cancellationDays: number;
  availabilityRef: string;
  bookingStatus: string;
  lastValidatedAt: string;
}

export interface Cart {
  id: string;
  currency: string;
  status: string;
  itemCount: number;
  categoriesPresent: ProductCategory[];
  items: CartItem[];
  promoCode: string | null;
  promoMessage: string | null;
  customerEmail: string | null;
  subtotalSellingDisplay: number;
  discountDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  subtotalSellingUsd: number;
  totalUsd: number;
}

export interface BookingItem {
  id: string;
  category: ProductCategory;
  supplierName: string;
  supplierBookingRef: string;
  productName: string;
  subtitle: string;
  image: string;
  destinationName: string;
  travelDate: string;
  endDate: string | null;
  quantity: number;
  details: Record<string, unknown>;
  guests: Record<string, unknown>;
  sellingPriceDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  totalUsd: number;
  netPriceUsd?: number;
  markupUsd?: number;
  cancellationPolicy: string;
  isRefundable: boolean;
  cancellationDays: number;
  availabilityRef: string;
  status: string;
  voucherCode: string;
}

export interface Booking {
  id: string;
  bookingReference: string;
  status: string;
  paymentStatus: string;
  currency: string;
  subtotalSellingDisplay: number;
  discountDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  totalUsd: number;
  subtotalNetUsd?: number;
  totalMarkupUsd?: number;
  promoCode: string | null;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationality?: string;
    city?: string;
    country?: string;
  };
  passengers: Array<Record<string, unknown>>;
  specialRequests: string | null;
  createdAt: string;
  items: BookingItem[];
  payments: Array<{
    id: string;
    method: string;
    provider: string;
    providerRef: string;
    cardBrand: string | null;
    cardLast4: string | null;
    amountDisplay: number;
    currency: string;
    status: string;
    createdAt: string;
  }>;
  cancellationRequests: Array<{
    id: string;
    bookingItemId: string | null;
    reason: string;
    notes: string | null;
    estimatedPenaltyUsd: number;
    estimatedRefundUsd: number;
    status: string;
    adminNotes: string | null;
    createdAt: string;
  }>;
}

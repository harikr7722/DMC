import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Users,
  Utensils,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';
import { addDaysIso, formatDate, formatMoney } from '../lib/format';
import type { HotelRoom, RoomRate } from '../types';

interface HotelPayload {
  hotel: {
    id: string;
    slug: string;
    name: string;
    destinationName: string;
    address: string;
    starRating: number;
    images: string[];
  };
  stayParams: { checkIn: string; checkOut: string; nights: number; roomsRequested: number; currency: string };
  rooms: HotelRoom[];
}

export function RoomSelectionPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currency } = useCurrency();
  const { addToCart } = useCart();

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || addDaysIso(7));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || addDaysIso(10));
  const [roomsCount, setRoomsCount] = useState(1);
  const [data, setData] = useState<HotelPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!idOrSlug) return;
    setLoading(true);
    apiRequest<HotelPayload>(`/hotels/${idOrSlug}?checkIn=${checkIn}&checkOut=${checkOut}&roomsCount=${roomsCount}`, {
      currencyOverride: currency,
    })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [idOrSlug, checkIn, checkOut, roomsCount, currency]);

  const handleAddRate = async (room: HotelRoom, rate: RoomRate) => {
    setAddingId(rate.id);
    setError(null);
    try {
      await addToCart({
        category: 'hotel',
        rateOrOptionId: rate.id,
        travelDate: checkIn,
        endDate: checkOut,
        quantity: roomsCount,
        details: {
          adults: 2,
          children: 0,
          roomName: room.name,
          boardBasis: rate.boardBasis,
        },
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAddingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-4">
        <div className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Link to={`/hotels/${data.hotel.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] mb-4">
        <ArrowLeft className="h-4 w-4" /> Back to {data.hotel.name}
      </Link>

      {/* Top Date & Room Control Bar */}
      <div className="card-surface p-5 mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Step: Room & Rate Plan Selection</span>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A] mt-0.5">{data.hotel.name}</h1>
          <p className="text-xs text-slate-500">{data.hotel.address} · {data.stayParams.nights} night(s)</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-[11px] font-semibold text-slate-500">
            Check-in
            <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="input-field mt-1" />
          </label>
          <label className="text-[11px] font-semibold text-slate-500">
            Check-out
            <input type="date" min={checkIn} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="input-field mt-1" />
          </label>
          <label className="text-[11px] font-semibold text-slate-500">
            Rooms
            <input type="number" min={1} max={5} value={roomsCount} onChange={(e) => setRoomsCount(Math.max(1, Number(e.target.value)))} className="input-field mt-1" />
          </label>
        </div>
      </div>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Room Cards with Rate Matrix */}
      <div className="space-y-6">
        {data.rooms.map((room) => (
          <div key={room.id} className="card-surface overflow-hidden">
            <div className="bg-slate-50/80 border-b border-slate-200 p-5 flex flex-col sm:flex-row gap-5">
              <ImageWithFallback src={room.images[0]} alt={room.name} className="sm:w-56 h-36 rounded-xl object-cover shrink-0" />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-bold text-[#0B1F3A]">{room.name}</h2>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-600">
                    {room.viewType}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{room.description}</p>
                <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-600 font-medium">
                  <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5 text-[#0B1F3A]" /> {room.bedType}</span>
                  <span className="inline-flex items-center gap-1"><Maximize2 className="h-3.5 w-3.5 text-[#0B1F3A]" /> {room.sizeSqm} m²</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-[#0B1F3A]" /> Max {room.maxOccupancy} guests</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {room.amenities.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {room.rates.map((rate) => (
                <div key={rate.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/40 transition-colors">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-[#0B1F3A]">{rate.ratePlanName}</span>
                      {rate.promoTag && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                          {rate.promoTag}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">via {rate.supplierName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A]">
                        <Utensils className="h-3.5 w-3.5 text-amber-600" /> {rate.boardBasis}
                      </span>
                      {rate.isRefundable ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" /> Free cancellation ({rate.cancellationDays}d prior)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                          <ShieldAlert className="h-3.5 w-3.5" /> Non-refundable
                        </span>
                      )}
                      <span className="text-slate-500">{rate.roomsAvailable} room(s) left</span>
                    </div>
                    <p className="text-xs text-slate-500">{rate.mealPlanDetail} · {rate.cancellationPolicy}</p>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-5 shrink-0">
                    <div className="text-right">
                      <div className="font-display text-xl font-extrabold text-[#0B1F3A]">
                        {formatMoney(rate.staySellingDisplay, currency)}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {formatMoney(rate.nightlySellingDisplay, currency)}/night · {roomsCount} rm × {data.stayParams.nights} nt
                      </p>
                      <p className="text-[10px] text-slate-400">
                        + {formatMoney(rate.stayTaxDisplay, currency)} tax = {formatMoney(rate.stayTotalDisplay, currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={addingId === rate.id}
                      onClick={() => handleAddRate(room, rate)}
                      className="btn-accent px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {addingId === rate.id ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Next Action Bar */}
      <div className="mt-8 bg-[#0B1F3A] text-white rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-sm">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>
            Stay dates: <strong>{formatDate(checkIn)} → {formatDate(checkOut)}</strong>. You can add airport transfers & tours before checkout!
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate(`/transfers/results?destination=${data.hotel.destinationName.toLowerCase()}`)} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer">
            + Add Transfer
          </button>
          <button type="button" onClick={() => navigate('/cart')} className="btn-accent px-4 py-2 text-xs cursor-pointer">
            Go to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

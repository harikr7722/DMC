import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Clock,
  MapPin,
  Maximize2,
  Star,
  Users,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StarRating } from '../components/StarRating';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest, trackRecentlyViewed } from '../lib/api';
import { addDaysIso, formatDate, formatMoney } from '../lib/format';
import type { HotelRoom } from '../types';

interface HotelDetailPayload {
  hotel: {
    id: string;
    slug: string;
    name: string;
    destinationName: string;
    country: string;
    starRating: number;
    guestRating: number;
    reviewCount: number;
    address: string;
    district: string;
    description: string;
    propertyType: string;
    checkInTime: string;
    checkOutTime: string;
    images: string[];
    facilities: string[];
    highlights: string[];
    badge: string | null;
  };
  stayParams: { checkIn: string; checkOut: string; nights: number; roomsRequested: number; currency: string };
  rooms: HotelRoom[];
}

export function HotelDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { currency } = useCurrency();
  const checkIn = searchParams.get('checkIn') || addDaysIso(7);
  const checkOut = searchParams.get('checkOut') || addDaysIso(10);
  const roomsParam = searchParams.get('rooms') || JSON.stringify([{ adults: 2, children: 0, childAges: [] }]);

  const [data, setData] = useState<HotelDetailPayload | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!idOrSlug) return;
    setLoading(true);
    apiRequest<HotelDetailPayload>(`/hotels/${idOrSlug}?checkIn=${checkIn}&checkOut=${checkOut}`, {
      currencyOverride: currency,
    })
      .then((res) => {
        setData(res);
        trackRecentlyViewed({
          category: 'hotel',
          productId: res.hotel.id,
          title: res.hotel.name,
          subtitle: `${res.hotel.district}, ${res.hotel.destinationName}`,
          image: res.hotel.images[0] ?? '',
          priceFromUsd: res.rooms[0]?.rates[0]?.nightlySellingDisplay ?? 0,
          link: `/hotels/${res.hotel.slug}`,
        });
      })
      .finally(() => setLoading(false));
  }, [idOrSlug, checkIn, checkOut, currency]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-96 rounded-3xl bg-slate-200 animate-pulse" />
        <div className="h-48 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Hotel not found</h1>
        <Link to="/hotels" className="btn-primary inline-block mt-4 px-5 py-2.5 text-sm">Back to Hotels</Link>
      </div>
    );
  }

  const { hotel, stayParams, rooms } = data;
  const lowestNight = Math.min(...rooms.flatMap((r) => r.rates.map((rt) => rt.nightlySellingDisplay)));
  const qs = new URLSearchParams({ checkIn, checkOut, rooms: roomsParam }).toString();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-4 flex items-center gap-2">
        <Link to="/" className="hover:text-[#0B1F3A]">Home</Link>
        <span>/</span>
        <Link to={`/hotels?destination=${hotel.destinationName.toLowerCase()}`} className="hover:text-[#0B1F3A]">
          {hotel.destinationName} Hotels
        </Link>
        <span>/</span>
        <span className="text-[#0B1F3A] font-medium truncate">{hotel.name}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <StarRating stars={hotel.starRating} size={15} />
            <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-xs font-semibold">
              {hotel.propertyType}
            </span>
            {hotel.badge && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                {hotel.badge}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0B1F3A]">{hotel.name}</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
            <MapPin className="h-4 w-4" /> {hotel.address}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-xs text-slate-500 block">From / night</span>
            <span className="font-display text-2xl font-extrabold text-[#0B1F3A]">
              {formatMoney(lowestNight, currency)}
            </span>
          </div>
          <Link to={`/hotels/${hotel.slug}/rooms?${qs}`} className="btn-accent px-5 py-3 text-sm inline-flex items-center gap-2">
            Choose Room <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Photo Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 mb-10">
        <div className="lg:col-span-8 h-72 sm:h-[420px] rounded-2xl overflow-hidden border border-slate-200">
          <ImageWithFallback
            src={hotel.images[activeImg] || hotel.images[0]}
            alt={hotel.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
          {hotel.images.slice(0, 3).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveImg(i)}
              className={`h-24 sm:h-[132px] rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                activeImg === i ? 'border-amber-500' : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <ImageWithFallback src={img} alt={`${hotel.name} ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Overview */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Property Overview</h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-bold">
                <Star className="h-4 w-4 fill-emerald-600 text-emerald-600" />
                {hotel.guestRating.toFixed(1)} / 5 ({hotel.reviewCount} reviews)
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">{hotel.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
              {hotel.highlights.map((hl) => (
                <div key={hl} className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 flex items-start gap-2 text-xs font-medium text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  {hl}
                </div>
              ))}
            </div>
          </div>

          {/* Facilities */}
          <div className="card-surface p-6">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A] mb-4">Facilities & Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {hotel.facilities.map((fac) => (
                <div key={fac} className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  {fac}
                </div>
              ))}
            </div>
          </div>

          {/* Room Preview */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Available Room Categories</h2>
              <Link to={`/hotels/${hotel.slug}/rooms?${qs}`} className="text-sm font-semibold text-amber-700 hover:underline">
                Compare all rate plans →
              </Link>
            </div>
            {rooms.map((rm) => (
              <div key={rm.id} className="card-surface p-5 flex flex-col sm:flex-row gap-5">
                <ImageWithFallback src={rm.images[0]} alt={rm.name} className="sm:w-52 h-36 rounded-xl object-cover shrink-0" />
                <div className="flex-1">
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{rm.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">{rm.description}</p>
                  <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {rm.bedType}</span>
                    <span className="inline-flex items-center gap-1"><Maximize2 className="h-3.5 w-3.5" /> {rm.sizeSqm} m²</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Up to {rm.maxOccupancy} guests</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-700">{rm.rates.length} rate plan(s) available</span>
                    <Link to={`/hotels/${hotel.slug}/rooms?${qs}`} className="btn-primary px-4 py-2 text-xs">
                      Select Room & Rate
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Stay Card */}
        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-4">
            <h3 className="font-display font-bold text-lg text-[#0B1F3A]">Your Stay Summary</h3>
            <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Check-in</span>
                <span className="font-semibold">{formatDate(stayParams.checkIn)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Check-out</span>
                <span className="font-semibold">{formatDate(stayParams.checkOut)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold">{stayParams.nights} night(s)</span>
              </div>
            </div>
            <div className="text-xs text-slate-500 space-y-1.5">
              <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /> Check-in: {hotel.checkInTime} · Check-out: {hotel.checkOutTime}</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Instant supplier confirmation</p>
            </div>
            <Link to={`/hotels/${hotel.slug}/rooms?${qs}`} className="btn-accent w-full py-3 text-sm text-center block">
              Proceed to Room Selection
            </Link>
            <Link to={`/transfers/results?destination=${hotel.destinationName.toLowerCase()}`} className="block text-center text-xs font-semibold text-[#0B1F3A] hover:underline">
              + Need an airport transfer too?
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

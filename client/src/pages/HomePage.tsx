import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Headphones,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Zap,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StarRating } from '../components/StarRating';
import { UnifiedSearchBar } from '../components/UnifiedSearchBar';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../lib/format';
import type { Destination } from '../types';

interface HomeData {
  currency: string;
  featuredDestinations: Destination[];
  popularHotels: Array<{
    id: string;
    slug: string;
    name: string;
    destinationName: string;
    destinationSlug: string;
    district: string;
    starRating: number;
    guestRating: number;
    reviewCount: number;
    propertyType: string;
    badge: string | null;
    image: string;
    priceFromDisplay: number;
  }>;
  popularActivities: Array<{
    id: string;
    slug: string;
    name: string;
    destinationName: string;
    category: string;
    tourType: string;
    durationHours: number;
    rating: number;
    reviewCount: number;
    badge: string | null;
    shortDescription: string;
    image: string;
    priceFromDisplay: number;
  }>;
  offers: Array<{
    id: string;
    title: string;
    subtitle: string;
    promoCode: string | null;
    badge: string;
    discountLabel: string;
    image: string;
    ctaLabel: string;
    ctaLink: string;
  }>;
  activePromos: Array<{
    code: string;
    title: string;
    description: string;
  }>;
  recentlyViewed: Array<{
    id: string;
    category: string;
    title: string;
    subtitle: string;
    image: string;
    priceFromUsd: number;
    link: string;
  }>;
}

export function HomePage() {
  const { currency } = useCurrency();
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<HomeData>('/home', { currencyOverride: currency })
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currency]);

  return (
    <div>
      {/* Hero Banner with Unified Search */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1800&q=80"
            alt="Dubai skyline at golden hour"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#071426]/80 via-[#0B1F3A]/75 to-[#0B1F3A]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-24 sm:pt-20 sm:pb-28">
          <div className="max-w-3xl mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-Supplier Direct DMC Booking Platform
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Hotels, Transfers & Curated Experiences —{' '}
              <span className="text-amber-400">One Seamless Cart</span>
            </h1>
            <p className="text-slate-200/90 text-base sm:text-lg mt-4 max-w-2xl leading-relaxed">
              Live rates compared across direct contracting and global bedbanks. Combine your stay,
              airport chauffeur, and skip-the-line tickets into a single instant-confirmed booking.
            </p>
          </div>

          <div className="text-slate-900">
            <UnifiedSearchBar defaultTab="hotels" />
          </div>
        </div>
      </section>

      {/* Value Props Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Layers, title: 'Unified Multi-Cart', sub: 'Book stay + ride + tours together' },
            { icon: Zap, title: 'Live Rate Deduplication', sub: 'Lowest rate across 5 suppliers' },
            { icon: ShieldCheck, title: 'Instant E-Vouchers', sub: 'QR vouchers issued immediately' },
            { icon: Headphones, title: '24/7 DMC Concierge', sub: 'Local operations on the ground' },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="card-surface p-4 flex items-center gap-3 shadow-sm">
                <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#0B1F3A] truncate">{v.title}</p>
                  <p className="text-[11px] text-slate-500 truncate">{v.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Special Offers / Promotional Banners */}
      {data && data.offers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Special Offers</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
                Exclusive DMC Promotions
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.offers.map((offer) => (
              <Link
                key={offer.id}
                to={offer.ctaLink}
                className="group relative h-60 rounded-2xl overflow-hidden shadow-sm border border-slate-200 block"
              >
                <ImageWithFallback
                  src={offer.image}
                  alt={offer.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/90 via-[#071426]/40 to-transparent" />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold uppercase tracking-wide">
                    {offer.discountLabel}
                  </span>
                  {offer.promoCode && (
                    <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#0B1F3A] text-[11px] font-bold">
                      {offer.promoCode}
                    </span>
                  )}
                </div>
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <h3 className="font-display text-xl font-bold">{offer.title}</h3>
                  <p className="text-xs text-slate-200 mt-1 line-clamp-2">{offer.subtitle}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 mt-3 group-hover:translate-x-1 transition-transform">
                    {offer.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Destinations</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
              Featured Global Gateways
            </h2>
          </div>
          <Link to="/destinations" className="text-sm font-semibold text-[#0B1F3A] hover:text-amber-600 inline-flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {(data?.featuredDestinations ?? []).map((dest) => (
            <Link
              key={dest.id}
              to={`/hotels?destination=${dest.slug}`}
              className="group relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200"
            >
              <ImageWithFallback
                src={dest.thumbnail}
                alt={dest.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/85 via-[#071426]/20 to-transparent" />
              <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-white/90 text-[#0B1F3A] text-[10px] font-bold tracking-wider">
                {dest.iataCode}
              </div>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">{dest.region}</p>
                <h3 className="font-display text-xl font-bold leading-tight">{dest.name}</h3>
                <p className="text-xs text-slate-200/90 mt-1 line-clamp-1">{dest.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Hotels */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Curated Stays</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
              Popular Hotels & Resorts
            </h2>
          </div>
          <Link to="/hotels" className="text-sm font-semibold text-[#0B1F3A] hover:text-amber-600 inline-flex items-center gap-1">
            All hotels <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading && !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.popularHotels ?? []).map((h) => (
              <Link
                key={h.id}
                to={`/hotels/${h.slug}`}
                className="group card-surface overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
              >
                <div className="relative h-52 overflow-hidden">
                  <ImageWithFallback
                    src={h.image}
                    alt={h.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {h.badge && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0B1F3A]/90 text-white text-[11px] font-semibold">
                      {h.badge}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 px-2 py-1 rounded-lg bg-white/95 text-[#0B1F3A] text-xs font-bold flex items-center gap-1 shadow-sm">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {h.guestRating.toFixed(1)}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <StarRating stars={h.starRating} size={13} />
                    <span className="text-[11px] font-medium text-slate-500">{h.destinationName}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0B1F3A] group-hover:text-amber-700 transition-colors line-clamp-1">
                    {h.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{h.district} · {h.propertyType}</p>
                  <div className="mt-auto pt-4 border-t border-slate-100 flex items-end justify-between">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        From / night
                      </span>
                      <span className="font-display text-lg font-extrabold text-[#0B1F3A]">
                        {formatMoney(h.priceFromDisplay, currency)}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1">
                      View Rooms <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Attractions & Recommended Experiences */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Recommended Experiences</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
              Top Attractions & Guided Tours
            </h2>
          </div>
          <Link to="/activities" className="text-sm font-semibold text-[#0B1F3A] hover:text-amber-600 inline-flex items-center gap-1">
            All activities <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.popularActivities ?? []).map((act) => (
            <Link
              key={act.id}
              to={`/activities/${act.slug}`}
              className="group card-surface overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
            >
              <div className="relative h-48 overflow-hidden">
                <ImageWithFallback
                  src={act.image}
                  alt={act.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {act.badge && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-600 text-white text-[11px] font-semibold">
                    {act.badge}
                  </span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium mb-1">
                  <span className="uppercase tracking-wider text-amber-700 font-semibold">{act.category}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {act.durationHours}h
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-[#0B1F3A] group-hover:text-amber-700 transition-colors line-clamp-2">
                  {act.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{act.shortDescription}</p>
                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {act.rating.toFixed(2)} <span className="text-slate-400 font-normal">({act.reviewCount})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">From / adult</span>
                    <span className="font-display font-extrabold text-[#0B1F3A]">
                      {formatMoney(act.priceFromDisplay, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Active Promo Codes Strip */}
      {data && data.activePromos.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
          <div className="bg-gradient-to-r from-[#0B1F3A] to-[#1D3E6B] rounded-3xl p-6 sm:p-10 text-white">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-md">
                <span className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Tag className="h-3.5 w-3.5" /> Active Coupon Codes
                </span>
                <h3 className="font-display text-2xl font-bold mt-2">Apply at Checkout & Save Instantly</h3>
                <p className="text-sm text-slate-300 mt-1.5">
                  Codes work across single items and multi-category hotel + transfer + activity carts.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
                {data.activePromos.map((p) => (
                  <div key={p.code} className="bg-white/10 border border-white/15 rounded-2xl p-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-400 text-[#0B1F3A] text-xs font-extrabold tracking-wider">
                      {p.code}
                    </span>
                    <p className="text-sm font-semibold mt-2">{p.title}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{p.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {data && data.recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A] mb-4">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.recentlyViewed.map((rv) => (
              <Link key={rv.id} to={rv.link} className="card-surface p-3 flex items-center gap-3 hover:shadow-md transition-shadow">
                <ImageWithFallback src={rv.image} alt={rv.title} className="h-16 w-16 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">{rv.category}</span>
                  <p className="text-sm font-semibold text-[#0B1F3A] truncate">{rv.title}</p>
                  <p className="text-xs text-slate-500 truncate">{rv.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

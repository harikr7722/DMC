import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Filter,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StarRating } from '../components/StarRating';
import { UnifiedSearchBar } from '../components/UnifiedSearchBar';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';
import { addDaysIso, formatMoney } from '../lib/format';
import type { HotelSearchItem } from '../types';

interface SearchMeta {
  suppliersQueried: string[];
  rawOfferCount: number;
  deduplicatedCount: number;
  cacheHit: boolean;
}

export function HotelResultsPage() {
  const [searchParams] = useSearchParams();
  const { currency } = useCurrency();
  const destination = searchParams.get('destination') || '';
  const checkIn = searchParams.get('checkIn') || addDaysIso(7);
  const checkOut = searchParams.get('checkOut') || addDaysIso(10);
  const roomsParam = searchParams.get('rooms') || JSON.stringify([{ adults: 2, children: 0, childAges: [] }]);

  const [results, setResults] = useState<HotelSearchItem[]>([]);
  const [meta, setMeta] = useState<SearchMeta | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [minStars, setMinStars] = useState(0);
  const [boardBasis, setBoardBasis] = useState('');
  const [refundableOnly, setRefundableOnly] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      destination,
      checkIn,
      checkOut,
      rooms: roomsParam,
      sortBy,
    });
    if (minStars > 0) qs.set('minStars', String(minStars));
    if (boardBasis) qs.set('boardBasis', boardBasis);
    if (refundableOnly) qs.set('refundableOnly', 'true');
    if (keyword.trim()) qs.set('q', keyword.trim());

    apiRequest<{ results: HotelSearchItem[]; meta: SearchMeta }>(`/search/hotels?${qs.toString()}`, {
      currencyOverride: currency,
    })
      .then((res) => {
        setResults(res.results);
        setMeta(res.meta);
      })
      .finally(() => setLoading(false));
  }, [destination, checkIn, checkOut, roomsParam, minStars, boardBasis, refundableOnly, sortBy, keyword, currency]);

  const stayQuery = new URLSearchParams({ checkIn, checkOut, rooms: roomsParam }).toString();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <UnifiedSearchBar defaultTab="hotels" compact initialDestination={destination || 'Dubai'} />
      </div>

      {/* Supplier Meta Strip */}
      {meta && (
        <div className="mb-6 bg-[#0B1F3A]/5 border border-[#0B1F3A]/10 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-[#0B1F3A]" />
            <span>
              Queried <strong>{meta.suppliersQueried.length} suppliers</strong> in parallel ·{' '}
              <strong>{meta.rawOfferCount}</strong> raw offers normalized & deduplicated into{' '}
              <strong>{results.length}</strong> properties
            </span>
          </div>
          <span className={`px-2 py-0.5 rounded-full font-semibold ${meta.cacheHit ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
            {meta.cacheHit ? 'Cached Result' : 'Live Supplier Feed'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Filters Sidebar */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="card-surface p-5 space-y-5 sticky top-20">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-[#0B1F3A] flex items-center gap-2">
                <Filter className="h-4 w-4" /> Filter Hotels
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMinStars(0);
                  setBoardBasis('');
                  setRefundableOnly(false);
                  setKeyword('');
                }}
                className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                Property Name
              </label>
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search hotel or district"
                className="input-field"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                Minimum Stars
              </label>
              <div className="flex gap-1.5">
                {[0, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setMinStars(s)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      minStars === s
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {s === 0 ? 'All' : `${s}★+`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                Board Basis
              </label>
              <select value={boardBasis} onChange={(e) => setBoardBasis(e.target.value)} className="input-field">
                <option value="">Any Meal Plan</option>
                <option value="Room Only">Room Only</option>
                <option value="Bed & Breakfast">Bed & Breakfast</option>
                <option value="Half Board">Half Board</option>
                <option value="All Inclusive">All Inclusive</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={refundableOnly}
                onChange={(e) => setRefundableOnly(e.target.checked)}
                className="h-4 w-4 accent-[#0B1F3A] rounded"
              />
              Free cancellation / refundable only
            </label>
          </div>
        </aside>

        {/* Results Column */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
              {destination ? `Hotels in ${destination}` : 'All Available Hotels'}{' '}
              <span className="text-slate-400 font-medium text-lg">({results.length})</span>
            </h1>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-slate-200 bg-white rounded-xl px-3 py-2 text-sm font-medium text-slate-700"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Guest Rating</option>
              <option value="stars_desc">Star Rating</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-52 rounded-2xl bg-slate-200 animate-pulse" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="card-surface p-12 text-center">
              <p className="font-display text-lg font-bold text-[#0B1F3A]">No hotels match your current filters.</p>
              <p className="text-sm text-slate-500 mt-1">Try broadening your destination, meal plan, or star rating.</p>
            </div>
          ) : (
            results.map((h) => (
              <div
                key={h.id}
                className="card-surface overflow-hidden flex flex-col md:flex-row hover:shadow-lg transition-shadow"
              >
                <div className="relative md:w-72 h-56 md:h-auto shrink-0">
                  <ImageWithFallback src={h.images[0]} alt={h.name} className="w-full h-full object-cover" />
                  {h.badge && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0B1F3A]/90 text-white text-[11px] font-semibold">
                      {h.badge}
                    </span>
                  )}
                  <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-white/95 text-[#0B1F3A] text-[10px] font-bold">
                    {h.suppliersCompared} supplier{h.suppliersCompared > 1 ? 's' : ''} compared
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StarRating stars={h.starRating} size={13} />
                        <span className="text-xs font-medium text-slate-500">{h.propertyType}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                        <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                        {h.guestRating.toFixed(1)} · {h.reviewCount} reviews
                      </span>
                    </div>
                    <Link
                      to={`/hotels/${h.slug}?${stayQuery}`}
                      className="block font-display text-xl font-bold text-[#0B1F3A] hover:text-amber-700 mt-1"
                    >
                      {h.name}
                    </Link>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" /> {h.district}, {h.destinationName}
                    </p>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-2">{h.shortDescription}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {h.facilities.slice(0, 5).map((fac) => (
                        <span key={fac} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                          {fac}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-end justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {h.boardBasisSample}
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                        Best rate via <strong className="text-slate-700">{h.bestSupplierName}</strong>
                        {h.isDirectContract && ' (Direct)'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">
                        {h.nights} night{h.nights > 1 ? 's' : ''} · {h.roomsRequested} room{h.roomsRequested > 1 ? 's' : ''}
                      </span>
                      <div className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                        {formatMoney(h.lowestNightlyDisplay, currency)}
                        <span className="text-xs font-medium text-slate-500"> / night</span>
                      </div>
                      <span className="text-[11px] text-slate-500 block mb-2">
                        Total stay {formatMoney(h.lowestStaySellingDisplay, currency)} + tax
                      </span>
                      <Link
                        to={`/hotels/${h.slug}/rooms?${stayQuery}`}
                        className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                      >
                        Select Room <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

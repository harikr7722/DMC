import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Star, Ticket } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { UnifiedSearchBar } from '../components/UnifiedSearchBar';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../lib/format';
import type { ActivityItem } from '../types';

const CATEGORIES = ['All', 'Attractions', 'Adventure', 'Sightseeing', 'Theme Parks', 'City Tours', 'Excursions'];

export function ActivitySearchPage() {
  const [searchParams] = useSearchParams();
  const { currency } = useCurrency();
  const destination = searchParams.get('destination') || '';
  const date = searchParams.get('date') || '';
  const adults = Number(searchParams.get('adults') || 2);
  const children = Number(searchParams.get('children') || 0);

  const [category, setCategory] = useState('All');
  const [tourType, setTourType] = useState('');
  const [results, setResults] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      destination,
      adults: String(adults),
      children: String(children),
    });
    if (date) qs.set('date', date);
    if (category !== 'All') qs.set('category', category);
    if (tourType) qs.set('tourType', tourType);

    apiRequest<{ results: ActivityItem[] }>(`/search/activities?${qs.toString()}`, {
      currencyOverride: currency,
    })
      .then((res) => setResults(res.results))
      .finally(() => setLoading(false));
  }, [destination, date, adults, children, category, tourType, currency]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <UnifiedSearchBar defaultTab="activities" compact initialDestination={destination || 'Dubai'} />
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                category === c
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          value={tourType}
          onChange={(e) => setTourType(e.target.value)}
          className="border border-slate-200 bg-white rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="">All Formats</option>
          <option value="ticket">Attraction Tickets</option>
          <option value="shared">Shared Tours</option>
          <option value="private">Private Tours</option>
        </select>
      </div>

      <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mb-5">
        {destination ? `Experiences & Attractions in ${destination}` : 'All Curated Experiences'}{' '}
        <span className="text-slate-400 font-medium text-lg">({results.length})</span>
      </h1>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => <div key={n} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />)}
        </div>
      ) : results.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-[#0B1F3A]">No experiences match these filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((act) => (
            <Link
              key={act.id}
              to={`/activities/${act.slug}${date ? `?date=${date}` : ''}`}
              className="group card-surface overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
            >
              <div className="relative h-52 overflow-hidden">
                <ImageWithFallback
                  src={act.images[0]}
                  alt={act.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {act.badge && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-600 text-white text-[11px] font-semibold">
                    {act.badge}
                  </span>
                )}
                <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-white/95 text-[#0B1F3A] text-[10px] font-bold uppercase">
                  {act.tourType}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span className="font-bold uppercase tracking-wider text-amber-700">{act.category} · {act.destinationName}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {act.durationHours}h</span>
                </div>
                <h2 className="font-display font-bold text-base text-[#0B1F3A] group-hover:text-amber-700 line-clamp-2">
                  {act.name}
                </h2>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{act.shortDescription}</p>
                <div className="flex items-center gap-3 mt-3 text-[11px] text-emerald-700 font-medium">
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Free cancellation</span>
                  <span className="inline-flex items-center gap-1"><Ticket className="h-3 w-3" /> E-Voucher</span>
                </div>
                <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs font-bold text-slate-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {act.rating.toFixed(2)} <span className="text-slate-400 font-normal">({act.reviewCount})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Adult from</span>
                    <span className="font-display text-lg font-extrabold text-[#0B1F3A]">
                      {formatMoney(act.adultPriceDisplay ?? 0, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

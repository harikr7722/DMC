import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Car, MapPin, Search, Sparkles } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { apiRequest } from '../lib/api';
import type { Destination } from '../types';

export function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (query.trim()) qs.set('q', query.trim());
    if (region) qs.set('region', region);
    apiRequest<{ destinations: Destination[] }>(`/destinations?${qs.toString()}`)
      .then((res) => setDestinations(res.destinations))
      .finally(() => setLoading(false));
  }, [query, region]);

  const regions = ['All', 'Middle East', 'Indian Ocean', 'Southeast Asia', 'Europe', 'East Asia'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Destination Directory</span>
          <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A] mt-1">Explore Our DMC Portfolio</h1>
          <p className="text-slate-500 text-sm mt-1">Direct hotel allotments, ground transfers, and curated excursions worldwide.</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city, country or IATA..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Region Filters */}
      <div className="flex flex-wrap gap-2 mb-8">
        {regions.map((r) => {
          const val = r === 'All' ? '' : r;
          const active = region === val;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(val)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'bg-[#0B1F3A] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => <div key={n} className="h-96 rounded-2xl bg-slate-200 animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.map((d) => (
            <div key={d.id} className="card-surface overflow-hidden flex flex-col hover:shadow-lg transition-shadow">
              <div className="relative h-52">
                <ImageWithFallback src={d.heroImage} alt={d.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/80 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0B1F3A] text-[11px] font-bold">
                  {d.iataCode} · {d.region}
                </div>
                <div className="absolute bottom-3 left-4 text-white">
                  <h2 className="font-display text-2xl font-bold">{d.name}</h2>
                  <p className="text-xs text-slate-200 inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {d.country} · Best: {d.bestSeason}
                  </p>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">{d.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {d.highlights.slice(0, 3).map((hl) => (
                    <span key={hl} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                      {hl}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 mt-auto pt-5 border-t border-slate-100">
                  <Link
                    to={`/hotels?destination=${d.slug}`}
                    className="flex flex-col items-center p-2 rounded-xl bg-slate-50 hover:bg-[#0B1F3A] hover:text-white transition-colors text-slate-700"
                  >
                    <Building2 className="h-4 w-4 mb-1" />
                    <span className="text-[11px] font-semibold">{d.counts?.hotels ?? 0} Hotels</span>
                  </Link>
                  <Link
                    to={`/transfers/results?destination=${d.slug}`}
                    className="flex flex-col items-center p-2 rounded-xl bg-slate-50 hover:bg-[#0B1F3A] hover:text-white transition-colors text-slate-700"
                  >
                    <Car className="h-4 w-4 mb-1" />
                    <span className="text-[11px] font-semibold">{d.counts?.transfers ?? 0} Transfers</span>
                  </Link>
                  <Link
                    to={`/activities?destination=${d.slug}`}
                    className="flex flex-col items-center p-2 rounded-xl bg-slate-50 hover:bg-[#0B1F3A] hover:text-white transition-colors text-slate-700"
                  >
                    <Sparkles className="h-4 w-4 mb-1" />
                    <span className="text-[11px] font-semibold">{d.counts?.activities ?? 0} Tours</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

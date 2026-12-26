import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';
import { addDaysIso, formatDate, formatMoney } from '../lib/format';
import type { TransferItem } from '../types';

export function TransferResultsPage() {
  const [searchParams] = useSearchParams();
  const { currency } = useCurrency();
  const { addToCart } = useCart();

  const destination = searchParams.get('destination') || 'Dubai';
  const transferType = searchParams.get('transferType') || '';
  const serviceMode = searchParams.get('serviceMode') || '';
  const tripType = (searchParams.get('tripType') === 'return' ? 'return' : 'one_way') as 'one_way' | 'return';
  const pickupDate = searchParams.get('pickupDate') || addDaysIso(7);
  const pickupTime = searchParams.get('pickupTime') || '14:00';
  const returnDate = searchParams.get('returnDate') || addDaysIso(12);
  const passengers = Number(searchParams.get('passengers') || 2);
  const luggage = Number(searchParams.get('luggage') || 2);

  const [results, setResults] = useState<TransferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [flightNumbers, setFlightNumbers] = useState<Record<string, string>>({});
  const [specialNotes, setSpecialNotes] = useState<Record<string, string>>({});
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      destination,
      tripType,
      pickupDate,
      pickupTime,
      passengers: String(passengers),
      luggage: String(luggage),
    });
    if (transferType) qs.set('transferType', transferType);
    if (serviceMode) qs.set('serviceMode', serviceMode);

    apiRequest<{ results: TransferItem[] }>(`/search/transfers?${qs.toString()}`, {
      currencyOverride: currency,
    })
      .then((res) => setResults(res.results))
      .finally(() => setLoading(false));
  }, [destination, transferType, serviceMode, tripType, pickupDate, pickupTime, passengers, luggage, currency]);

  const handleBook = async (t: TransferItem) => {
    setAddingId(t.id);
    try {
      await addToCart({
        category: 'transfer',
        rateOrOptionId: t.id,
        travelDate: pickupDate,
        endDate: tripType === 'return' ? returnDate : undefined,
        quantity: 1,
        details: {
          tripType,
          pickupLocation: t.pickupLocation,
          dropoffLocation: t.dropoffLocation,
          pickupTime,
          returnDate: tripType === 'return' ? returnDate : null,
          flightNumber: flightNumbers[t.id] || '',
          specialRequest: specialNotes[t.id] || '',
          passengers,
          luggage,
        },
      });
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="card-surface p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Transfer Results</span>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            {destination} · {tripType === 'return' ? 'Return' : 'One-Way'} Transfers
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatDate(pickupDate)} at {pickupTime} · {passengers} passenger(s) · {luggage} bag(s)
          </p>
        </div>
        <Link to="/transfers" className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50">
          Modify Search
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => <div key={n} className="h-48 rounded-2xl bg-slate-200 animate-pulse" />)}
        </div>
      ) : results.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-[#0B1F3A]">No vehicles match that passenger/luggage capacity.</p>
          <Link to="/transfers" className="btn-primary inline-block mt-4 px-5 py-2.5 text-sm">Adjust Search</Link>
        </div>
      ) : (
        <div className="space-y-5">
          {results.map((t) => (
            <div key={t.id} className="card-surface overflow-hidden flex flex-col md:flex-row">
              <div className="md:w-64 h-48 md:h-auto shrink-0 relative">
                <ImageWithFallback src={t.image} alt={t.name} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#0B1F3A]/90 text-white text-[10px] font-bold uppercase">
                  {t.serviceMode}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                      {t.vehicleCategory} · {t.transferType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-slate-500">via {t.supplierName}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#0B1F3A] mt-0.5">{t.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{t.vehicleModel} · {t.pickupLocation} → {t.dropoffLocation}</p>

                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-[#0B1F3A]" /> Max {t.maxPassengers} pax</span>
                    <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5 text-[#0B1F3A]" /> Max {t.maxLuggage} bags</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#0B1F3A]" /> ~{t.durationMinutes} min ({t.distanceKm} km)</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {t.features.map((f) => (
                      <span key={f} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                        <CheckCircle2 className="h-3 w-3" /> {f}
                      </span>
                    ))}
                  </div>

                  {/* Flight & Special Request Inline Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    <div className="relative">
                      <Plane className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        placeholder="Flight # (e.g. EK 204 — optional)"
                        value={flightNumbers[t.id] || ''}
                        onChange={(e) => setFlightNumbers((p) => ({ ...p, [t.id]: e.target.value }))}
                        className="input-field pl-8 py-1.5 text-xs"
                      />
                    </div>
                    <input
                      placeholder="Special request (child seat, meet sign...)"
                      value={specialNotes[t.id] || ''}
                      onChange={(e) => setSpecialNotes((p) => ({ ...p, [t.id]: e.target.value }))}
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" /> {t.cancellationPolicy}
                  </span>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                        {formatMoney(t.sellingPriceDisplay, currency)}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {t.pricingUnitLabel} · {tripType === 'return' ? `includes ${t.returnDiscountPct}% return discount` : 'one-way'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={addingId === t.id}
                      onClick={() => handleBook(t)}
                      className="btn-accent px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {addingId === t.id ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

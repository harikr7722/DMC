import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Trash2, Users } from 'lucide-react';
import { CheckoutStepper } from '../components/CheckoutStepper';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatMoney } from '../lib/format';

export interface PassengerDraft {
  fullName: string;
  type: 'Adult' | 'Child';
  age?: string;
  passport?: string;
  nationality?: string;
}

const DRAFT_KEY = 'solara_checkout_draft';

export function loadCheckoutDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') as {
      passengers?: PassengerDraft[];
      specialRequests?: string;
      customer?: Record<string, string>;
    };
  } catch {
    return {};
  }
}

export function saveCheckoutDraft(patch: Record<string, unknown>) {
  const prev = loadCheckoutDraft();
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...prev, ...patch }));
}

export function PassengerInfoPage() {
  const navigate = useNavigate();
  const { cart } = useCart();
  const { user } = useAuth();
  const [passengers, setPassengers] = useState<PassengerDraft[]>([
    {
      fullName: user ? `${user.firstName} ${user.lastName}` : '',
      type: 'Adult',
      nationality: user?.nationality || '',
      passport: user?.passportNumber || '',
    },
    { fullName: '', type: 'Adult', nationality: '', passport: '' },
  ]);
  const [specialRequests, setSpecialRequests] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const draft = loadCheckoutDraft();
    if (draft.passengers && draft.passengers.length > 0) setPassengers(draft.passengers);
    if (draft.specialRequests) setSpecialRequests(draft.specialRequests);
  }, []);

  const updatePax = (idx: number, patch: Partial<PassengerDraft>) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passengers[0]?.fullName.trim()) {
      setError('Please enter at least the Lead Guest / Passenger full name.');
      return;
    }
    saveCheckoutDraft({
      passengers: passengers.filter((p) => p.fullName.trim().length > 0),
      specialRequests,
    });
    navigate('/checkout/customer');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <CheckoutStepper activeStep={2} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleNext} className="lg:col-span-8 space-y-6">
          <div className="card-surface p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A] flex items-center gap-2">
                  <Users className="h-6 w-6 text-amber-600" /> Guest & Passenger Details
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Enter names exactly as shown on passports for hotels, transfers, and attraction tickets.
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>
            )}

            <div className="space-y-4">
              {passengers.map((p, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
                      {idx === 0 ? 'Lead Guest / Passenger 1' : `Passenger ${idx + 1}`}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setPassengers((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <label className="sm:col-span-5 text-xs font-semibold text-slate-600">
                      Full Name *
                      <input
                        value={p.fullName}
                        onChange={(e) => updatePax(idx, { fullName: e.target.value })}
                        placeholder="e.g. Aria Patel"
                        required={idx === 0}
                        className="input-field mt-1 font-normal"
                      />
                    </label>
                    <label className="sm:col-span-2 text-xs font-semibold text-slate-600">
                      Type
                      <select
                        value={p.type}
                        onChange={(e) => updatePax(idx, { type: e.target.value as 'Adult' | 'Child' })}
                        className="input-field mt-1 font-normal"
                      >
                        <option>Adult</option>
                        <option>Child</option>
                      </select>
                    </label>
                    <label className="sm:col-span-2 text-xs font-semibold text-slate-600">
                      Nationality
                      <input
                        value={p.nationality || ''}
                        onChange={(e) => updatePax(idx, { nationality: e.target.value })}
                        placeholder="Optional"
                        className="input-field mt-1 font-normal"
                      />
                    </label>
                    <label className="sm:col-span-3 text-xs font-semibold text-slate-600">
                      Passport #
                      <input
                        value={p.passport || ''}
                        onChange={(e) => updatePax(idx, { passport: e.target.value })}
                        placeholder="Optional"
                        className="input-field mt-1 font-normal"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPassengers((prev) => [...prev, { fullName: '', type: 'Adult' }])}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A] hover:text-amber-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Another Passenger
            </button>
          </div>

          <div className="card-surface p-6">
            <label className="block">
              <span className="font-display font-bold text-[#0B1F3A] text-base">Special Requests (Optional)</span>
              <p className="text-xs text-slate-500 mt-0.5 mb-2">
                Early check-in, adjacent rooms, baby cot, dietary notes, or child car seat for transfers.
              </p>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Share any preferences for our operations desk and suppliers..."
                className="input-field"
              />
            </label>
          </div>

          <div className="flex items-center justify-between">
            <Link to="/cart" className="text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Back to Cart
            </Link>
            <button type="submit" className="btn-accent px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer">
              Continue to Customer Info <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-3">
            <h2 className="font-display font-bold text-[#0B1F3A]">Itinerary Snapshot</h2>
            <div className="divide-y divide-slate-100">
              {(cart?.items ?? []).map((i) => (
                <div key={i.id} className="py-2.5 text-xs">
                  <span className="uppercase text-[10px] font-bold text-amber-700">{i.category}</span>
                  <p className="font-semibold text-[#0B1F3A]">{i.productName}</p>
                  <p className="text-slate-500">{i.travelDate}</p>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-sm font-semibold text-slate-600">Total Due</span>
              <span className="font-display text-xl font-extrabold text-[#0B1F3A]">
                {formatMoney(cart?.totalDisplay ?? 0, cart?.currency)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

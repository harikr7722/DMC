import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { CheckoutStepper } from '../components/CheckoutStepper';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';

export function CartPage() {
  const navigate = useNavigate();
  const { cart, updateItem, removeItem, applyPromo, revalidate, showToast } = useCart();
  const [promoInput, setPromoInput] = useState(cart?.promoCode || '');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [revalidating, setRevalidating] = useState(false);
  const [issues, setIssues] = useState<Array<{ itemId: string; productName: string; issue: string; severity: string }>>([]);
  const [recoveryEmail, setRecoveryEmail] = useState(cart?.customerEmail || '');
  const [recoverySaved, setRecoverySaved] = useState(false);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyPromo(promoInput.trim() || null);
    setPromoFeedback({ ok: res.valid, msg: res.message });
  };

  const handleRevalidate = async () => {
    setRevalidating(true);
    try {
      const res = await revalidate();
      setIssues(res.issues);
      if (res.valid && res.issues.length === 0) {
        showToast('All items revalidated — live availability & pricing confirmed!');
      }
    } finally {
      setRevalidating(false);
    }
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.includes('@')) return;
    await apiRequest('/cart/recovery-email', {
      method: 'POST',
      body: JSON.stringify({ email: recoveryEmail }),
    });
    setRecoverySaved(true);
  };

  const catIcon = (cat: string) => {
    if (cat === 'hotel') return <Building2 className="h-3.5 w-3.5" />;
    if (cat === 'transfer') return <Car className="h-3.5 w-3.5" />;
    return <Sparkles className="h-3.5 w-3.5" />;
  };

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="card-surface p-12">
          <div className="h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="h-8 w-8 text-slate-400" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">Your Unified Trip Cart Is Empty</h1>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Add a hotel stay, airport transfer, and attraction tickets together — then check out once with unified promo codes and instant e-vouchers.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link to="/hotels" className="btn-primary px-5 py-2.5 text-sm">Browse Hotels</Link>
            <Link to="/transfers" className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50">
              Find Transfers
            </Link>
            <Link to="/activities" className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50">
              Explore Activities
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <CheckoutStepper activeStep={1} />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A]">Unified Shopping Cart</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {cart.itemCount} item(s) across{' '}
            <strong className="capitalize">{cart.categoriesPresent.join(', ')}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={handleRevalidate}
          disabled={revalidating}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${revalidating ? 'animate-spin' : ''}`} />
          Revalidate Availability & Price
        </button>
      </div>

      {issues.length > 0 && (
        <div className="mb-6 space-y-2">
          {issues.map((iss) => (
            <div
              key={iss.itemId}
              className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
                iss.severity === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span><strong>{iss.productName}:</strong> {iss.issue}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="card-surface p-5 flex flex-col sm:flex-row gap-5">
              <ImageWithFallback src={item.image} alt={item.productName} className="sm:w-44 h-32 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0B1F3A]/8 text-[#0B1F3A] text-[10px] font-bold uppercase tracking-wider">
                    {catIcon(item.category)} {item.category}
                  </span>
                  <span className="text-[11px] text-slate-400">Ref: {item.availabilityRef}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A] mt-1">{item.productName}</h2>
                <p className="text-xs text-slate-600 mt-0.5">{item.subtitle}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {item.destinationName} · {formatDate(item.travelDate)}
                  {item.endDate ? ` → ${formatDate(item.endDate)}` : ''}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium mt-1.5 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {item.cancellationPolicy}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {item.category !== 'activity' && (
                      <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => item.quantity > 1 && updateItem(item.id, { quantity: item.quantity - 1 })}
                          className="px-2.5 py-1 text-sm hover:bg-slate-100 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="px-3 py-1 text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                          className="px-2.5 py-1 text-sm hover:bg-slate-100 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>

                  <div className="text-right">
                    <div className="font-display text-xl font-extrabold text-[#0B1F3A]">
                      {formatMoney(item.sellingPriceDisplay, cart.currency)}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      + {formatMoney(item.taxDisplay, cart.currency)} tax
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Cross-sell strip to encourage multi-product booking */}
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-amber-900">
              Complete your itinerary — add missing services in the same checkout!
            </span>
            <div className="flex flex-wrap gap-2">
              {!cart.categoriesPresent.includes('hotel') && (
                <Link to="/hotels" className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900">
                  + Add Hotel
                </Link>
              )}
              {!cart.categoriesPresent.includes('transfer') && (
                <Link to="/transfers" className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900">
                  + Add Transfer
                </Link>
              )}
              {!cart.categoriesPresent.includes('activity') && (
                <Link to="/activities" className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900">
                  + Add Activity
                </Link>
              )}
            </div>
          </div>

          {/* Abandoned Cart Recovery Email Save */}
          <form onSubmit={handleSaveEmail} className="card-surface p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="text-xs font-bold text-[#0B1F3A]">Save this cart for later?</p>
              <p className="text-[11px] text-slate-500">Leave your email to recover this itinerary anytime.</p>
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field py-1.5 text-xs w-48"
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                {recoverySaved ? 'Saved ✓' : 'Save'}
              </button>
            </div>
          </form>
        </div>

        {/* Summary & Promo */}
        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Order Summary</h2>

            <form onSubmit={handleApplyPromo} className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" /> Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="SOLARA10 or BUNDLE15"
                  className="input-field py-2 text-xs font-semibold uppercase"
                />
                <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">
                  Apply
                </button>
              </div>
              {promoFeedback && (
                <p className={`text-xs font-medium ${promoFeedback.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {promoFeedback.msg}
                </p>
              )}
              {cart.promoCode && (
                <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg">
                  <span>Active: <strong>{cart.promoCode}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      setPromoInput('');
                      applyPromo(null);
                      setPromoFeedback(null);
                    }}
                    className="underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({cart.itemCount} items)</span>
                <span className="font-semibold text-slate-900">
                  {formatMoney(cart.subtotalSellingDisplay, cart.currency)}
                </span>
              </div>
              {cart.discountDisplay > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount</span>
                  <span className="font-semibold">−{formatMoney(cart.discountDisplay, cart.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxes & Service Fees</span>
                <span className="font-semibold text-slate-900">{formatMoney(cart.taxDisplay, cart.currency)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 items-baseline">
                <span className="font-display font-bold text-[#0B1F3A]">Total Due</span>
                <span className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                  {formatMoney(cart.totalDisplay, cart.currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout/passengers')}
              className="btn-accent w-full py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              Continue to Passenger Info <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

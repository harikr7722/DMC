import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building, CreditCard, Lock, Smartphone, Wallet } from 'lucide-react';
import { CheckoutStepper } from '../components/CheckoutStepper';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../lib/format';
import type { Booking } from '../types';
import { loadCheckoutDraft } from './PassengerInfoPage';

export function PaymentPage() {
  const navigate = useNavigate();
  const { cart, refreshCart } = useCart();
  const { user } = useAuth();
  const draft = loadCheckoutDraft();

  const [method, setMethod] = useState<'card' | 'upi' | 'wallet' | 'bank_transfer'>('card');
  const [cardHolder, setCardHolder] = useState(
    draft.customer?.firstName ? `${draft.customer.firstName} ${draft.customer.lastName}` : user ? `${user.firstName} ${user.lastName}` : 'Aria Patel'
  );
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('08/29');
  const [cvv, setCvv] = useState('842');
  const [upiId, setUpiId] = useState('traveler@solara');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const customer = draft.customer?.email
      ? draft.customer
      : {
          firstName: user?.firstName || 'Guest',
          lastName: user?.lastName || 'Traveler',
          email: user?.email || 'guest@solaradmc.com',
          phone: user?.phone || '+971 50 000 0000',
        };

    try {
      const idempotencyKey = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiRequest<{ booking: Booking }>('/checkout', {
        method: 'POST',
        body: JSON.stringify({
          customer,
          passengers: draft.passengers || [{ fullName: `${customer.firstName} ${customer.lastName}`, type: 'Adult' }],
          specialRequests: draft.specialRequests || '',
          paymentMethod: method,
          paymentDetails: { cardHolder, cardNumber, expiry, cvv, upiId },
          idempotencyKey,
        }),
      });
      sessionStorage.removeItem('solara_checkout_draft');
      await refreshCart();
      navigate(`/bookings/${res.booking.bookingReference}/confirmation`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="card-surface p-10">
          <p className="font-display text-xl font-bold text-[#0B1F3A]">No active items in cart to pay for.</p>
          <Link to="/" className="btn-primary inline-block mt-4 px-5 py-2.5 text-sm">Return Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <CheckoutStepper activeStep={4} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handlePay} className="lg:col-span-8 space-y-6">
          <div className="card-surface p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">Secure Payment</h1>
                <p className="text-sm text-slate-500 mt-0.5">Sandbox gateway — use test card 4242...4242 (or ending in 0002 to simulate decline).</p>
              </div>
              <Lock className="h-6 w-6 text-emerald-600" />
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                {error}
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'card', label: 'Card', icon: CreditCard },
                { id: 'upi', label: 'UPI / Instant', icon: Smartphone },
                { id: 'wallet', label: 'Digital Wallet', icon: Wallet },
                { id: 'bank_transfer', label: 'Bank Transfer', icon: Building },
              ].map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id as typeof method)}
                    className={`p-3.5 rounded-xl border text-center flex flex-col items-center gap-1.5 text-xs font-bold cursor-pointer transition-all ${
                      active
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {method === 'card' && (
              <div className="space-y-4 pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Cardholder Name
                  <input required value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} className="input-field mt-1.5 font-normal" />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Card Number
                  <input required value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} className="input-field mt-1.5 font-mono" />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Expiry (MM/YY)
                    <input required value={expiry} onChange={(e) => setExpiry(e.target.value)} className="input-field mt-1.5 font-mono" />
                  </label>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    CVV
                    <input required value={cvv} onChange={(e) => setCvv(e.target.value)} className="input-field mt-1.5 font-mono" />
                  </label>
                </div>
              </div>
            )}

            {method === 'upi' && (
              <div className="pt-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  UPI / Instant Pay ID
                  <input required value={upiId} onChange={(e) => setUpiId(e.target.value)} className="input-field mt-1.5 font-normal" />
                </label>
              </div>
            )}

            {(method === 'wallet' || method === 'bank_transfer') && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
                Instant sandbox settlement enabled for <strong>{method.replace('_', ' ').toUpperCase()}</strong>. Click below to confirm all supplier reservations and generate your QR e-vouchers.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <Link to="/checkout/customer" className="text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn-accent px-8 py-3.5 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-lg"
            >
              <Lock className="h-4 w-4" />
              {submitting ? 'Confirming with Suppliers...' : `Pay ${formatMoney(cart.totalDisplay, cart.currency)} & Confirm`}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-4">
            <h2 className="font-display font-bold text-[#0B1F3A]">Final Order Summary</h2>
            <div className="divide-y divide-slate-100">
              {cart.items.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="uppercase text-[10px] font-bold text-amber-700">{item.category}</span>
                    <p className="font-semibold text-[#0B1F3A] truncate">{item.productName}</p>
                    <p className="text-slate-500 truncate">{item.subtitle}</p>
                  </div>
                  <span className="font-bold text-slate-900 shrink-0">
                    {formatMoney(item.sellingPriceDisplay, cart.currency)}
                  </span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 text-sm pt-2 border-t border-slate-100">
              {cart.discountDisplay > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo ({cart.promoCode})</span>
                  <span>−{formatMoney(cart.discountDisplay, cart.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxes & Fees</span>
                <span>{formatMoney(cart.taxDisplay, cart.currency)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 font-display font-extrabold text-xl text-[#0B1F3A]">
                <span>Total Charged</span>
                <span>{formatMoney(cart.totalDisplay, cart.currency)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

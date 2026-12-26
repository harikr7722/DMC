import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { CheckoutStepper } from '../components/CheckoutStepper';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatMoney } from '../lib/format';
import { loadCheckoutDraft, saveCheckoutDraft } from './PassengerInfoPage';

export function CustomerInfoPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart } = useCart();

  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    nationality: user?.nationality || '',
    address: '',
    city: '',
    country: '',
    companyName: '',
  });

  useEffect(() => {
    const draft = loadCheckoutDraft();
    if (draft.customer) {
      setForm((prev) => ({ ...prev, ...draft.customer }));
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveCheckoutDraft({ customer: form });
    navigate('/checkout/payment');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <CheckoutStepper activeStep={3} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          <div className="card-surface p-6 space-y-5">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A] flex items-center gap-2">
                <Mail className="h-6 w-6 text-amber-600" /> Customer & Billing Information
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                We’ll send your booking confirmation, tax invoice, and QR e-vouchers to this address.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                First Name *
                <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Last Name *
                <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Email Address *
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Mobile / WhatsApp *
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+971 50 000 0000" className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Nationality
                <input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Company / Agency (Optional)
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="sm:col-span-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Billing Address
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                City
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Country
                <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input-field mt-1.5 font-normal" />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Link to="/checkout/passengers" className="text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] inline-flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Back to Passengers
            </Link>
            <button type="submit" className="btn-accent px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer">
              Continue to Payment <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-3">
            <h2 className="font-display font-bold text-[#0B1F3A]">Price Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatMoney(cart?.subtotalSellingDisplay ?? 0, cart?.currency)}</span>
              </div>
              {(cart?.discountDisplay ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({cart?.promoCode})</span>
                  <span>−{formatMoney(cart?.discountDisplay ?? 0, cart?.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxes & Fees</span>
                <span>{formatMoney(cart?.taxDisplay ?? 0, cart?.currency)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 font-display font-extrabold text-xl text-[#0B1F3A]">
                <span>Total</span>
                <span>{formatMoney(cart?.totalDisplay ?? 0, cart?.currency)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

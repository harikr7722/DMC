import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest } from '../lib/api';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { currencies, setCurrency } = useCurrency();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    nationality: '',
    passportNumber: '',
    preferredCurrency: 'USD',
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || '',
        nationality: user.nationality || '',
        passportNumber: user.passportNumber || '',
        preferredCurrency: user.preferredCurrency || 'USD',
      });
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="card-surface p-10">
          <p className="font-display text-xl font-bold text-[#0B1F3A]">Please sign in to manage your profile.</p>
          <Link to="/auth" className="btn-accent inline-block mt-4 px-6 py-2.5 text-sm">Sign In</Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await apiRequest('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setCurrency(form.preferredCurrency);
      await refreshUser();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-[#0B1F3A] text-amber-300 font-display font-extrabold text-xl flex items-center justify-center">
            {user.firstName[0]}{user.lastName[0]}
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">{user.firstName} {user.lastName}</h1>
            <p className="text-sm text-slate-500">{user.email} · <span className="uppercase text-xs font-bold text-amber-700">{user.role}</span></p>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex items-center gap-2.5">
          <Award className="h-5 w-5 text-amber-600" />
          <div>
            <span className="block text-[10px] font-bold uppercase text-amber-700">Solara Rewards</span>
            <span className="font-display font-extrabold text-lg text-[#0B1F3A]">{user.loyaltyPoints} pts</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
          <UserIcon className="h-5 w-5 text-amber-600" /> Personal & Travel Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            First Name
            <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field mt-1.5 font-normal" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Last Name
            <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field mt-1.5 font-normal" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Phone Number
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field mt-1.5 font-normal" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Nationality
            <input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="input-field mt-1.5 font-normal" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Passport Number
            <input value={form.passportNumber} onChange={(e) => setForm({ ...form, passportNumber: e.target.value })} className="input-field mt-1.5 font-normal" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Preferred Currency
            <select value={form.preferredCurrency} onChange={(e) => setForm({ ...form, preferredCurrency: e.target.value })} className="input-field mt-1.5 font-normal">
              {currencies.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-sm font-semibold text-emerald-700 inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Profile updated successfully
            </span>
          ) : <span />}
          <button type="submit" disabled={saving} className="btn-primary px-6 py-2.5 text-sm cursor-pointer disabled:opacity-60">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

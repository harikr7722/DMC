import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    nationality: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        navigate(u.role === 'admin' ? '/admin' : '/');
      } else {
        await register({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone || undefined,
          nationality: form.nationality || undefined,
        });
        navigate('/');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const u = await login(email, password);
      navigate(u.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="card-surface p-7 space-y-6">
        <div className="text-center">
          <div className="h-12 w-12 rounded-2xl bg-[#0B1F3A] text-amber-400 flex items-center justify-center mx-auto mb-3">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login' ? 'Access bookings, e-vouchers & member pricing.' : 'Join Solara DMC and earn rewards on every trip.'}
          </p>
        </div>

        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`py-2 rounded-lg cursor-pointer ${mode === 'login' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(null); }}
            className={`py-2 rounded-lg cursor-pointer ${mode === 'register' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'}`}
          >
            Register
          </button>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-600">
                First Name
                <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field mt-1 font-normal" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Last Name
                <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field mt-1 font-normal" />
              </label>
            </div>
          )}
          <label className="block text-xs font-semibold text-slate-600">
            Email Address
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1 font-normal" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Password
            <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field mt-1 font-normal" />
          </label>
          {mode === 'register' && (
            <label className="block text-xs font-semibold text-slate-600">
              Mobile Phone (Optional)
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field mt-1 font-normal" />
            </label>
          )}

          {mode === 'login' && (
            <div className="text-right">
              <Link to="/forgot-password" className="text-xs font-semibold text-amber-700 hover:underline">
                Forgot password?
              </Link>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 text-sm cursor-pointer disabled:opacity-60">
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">One-Click Demo Login</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickLogin('guest@solaradmc.com', 'Guest@123')}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              Demo Guest
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin@solaradmc.com', 'Admin@123')}
              className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

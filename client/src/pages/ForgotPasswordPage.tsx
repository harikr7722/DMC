import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { apiRequest } from '../lib/api';

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('guest@solaradmc.com');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string; demoResetToken: string | null }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.demoResetToken) {
        setToken(res.demoResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setMessage(res.message);
      setStep('done');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="card-surface p-7 space-y-5">
        <div className="text-center">
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-3">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">Reset Password</h1>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}

        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-xs text-slate-500 text-center">Enter your registered email to receive a password reset token.</p>
            <label className="block text-xs font-semibold text-slate-600">
              Email Address
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field mt-1 font-normal" />
            </label>
            <button type="submit" className="btn-primary w-full py-2.5 text-sm cursor-pointer">Send Reset Token</button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {message} {token && <span className="block mt-1">Sandbox token pre-filled below.</span>}
            </div>
            <label className="block text-xs font-semibold text-slate-600">
              Reset Token
              <input required value={token} onChange={(e) => setToken(e.target.value)} className="input-field mt-1 font-mono text-xs" />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              New Password (min 6 characters)
              <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-field mt-1 font-normal" />
            </label>
            <button type="submit" className="btn-accent w-full py-2.5 text-sm cursor-pointer">Update Password</button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-medium text-slate-700">{message}</p>
            <Link to="/auth" className="btn-primary inline-block px-6 py-2.5 text-sm">Return to Sign In</Link>
          </div>
        )}
      </div>
    </div>
  );
}

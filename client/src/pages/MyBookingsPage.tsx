import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDate, formatMoney, statusColor } from '../lib/format';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [lookupRef, setLookupRef] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<{ bookings: Booking[] }>('/bookings')
      .then((res) => setBookings(res.bookings))
      .finally(() => setLoading(false));
  }, [user]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupRef.trim()) {
      navigate(`/bookings/${lookupRef.trim().toUpperCase()}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Trip Management</span>
          <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A] mt-1">My Bookings</h1>
        </div>
        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              placeholder="Lookup Ref (e.g. SLR-DEMO99)"
              className="input-field pl-9 w-64 text-xs"
            />
          </div>
          <button type="submit" className="btn-primary px-4 py-2 text-xs cursor-pointer">Find</button>
        </form>
      </div>

      {!authLoading && !user ? (
        <div className="card-surface p-10 text-center">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Sign in to view all your trips</h2>
          <p className="text-sm text-slate-500 mt-1">
            Or look up any guest booking above using your booking reference (try <strong>SLR-DEMO99</strong>).
          </p>
          <Link to="/auth" className="btn-accent inline-block mt-5 px-6 py-2.5 text-sm">Sign In / Register</Link>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => <div key={n} className="h-36 rounded-2xl bg-slate-200 animate-pulse" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-[#0B1F3A]">You haven’t made any bookings yet.</p>
          <Link to="/" className="btn-primary inline-block mt-4 px-5 py-2.5 text-sm">Start Planning</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="card-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-shadow">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-extrabold text-lg text-[#0B1F3A]">{b.bookingReference}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${statusColor(b.status)}`}>
                    {b.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-slate-700 font-medium">
                  {b.items.map((i) => i.productName).join(' · ')}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Booked {formatDate(b.createdAt)}</span>
                  <span>{b.items.length} service(s)</span>
                </p>
              </div>
              <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Total</span>
                  <span className="font-display text-xl font-extrabold text-[#0B1F3A]">
                    {formatMoney(b.totalDisplay, b.currency)}
                  </span>
                </div>
                <Link to={`/bookings/${b.bookingReference}`} className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
                  Details <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';

interface CancelEstimate {
  bookingReference: string;
  currency: string;
  totalPenaltyDisplay: number;
  totalRefundDisplay: number;
  breakdown: Array<{
    bookingItemId: string;
    productName: string;
    category: string;
    travelDate: string;
    itemTotalUsd: number;
    penaltyUsd: number;
    refundUsd: number;
    policyNote: string;
  }>;
}

export function CancellationPage() {
  const { ref } = useParams();
  const navigate = useNavigate();
  const [estimate, setEstimate] = useState<CancelEstimate | null>(null);
  const [reason, setReason] = useState('Change of travel plans');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ref) return;
    apiRequest<{ estimate: CancelEstimate }>(`/bookings/${ref}/cancel-estimate`)
      .then((res) => setEstimate(res.estimate))
      .catch((e) => setError(e.message));
  }, [ref]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ref) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/bookings/${ref}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason, notes }),
      });
      navigate(`/bookings/${ref}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link to={`/bookings/${ref}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] mb-5">
        <ArrowLeft className="h-4 w-4" /> Back to Booking {ref}
      </Link>

      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">Request Cancellation</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review the policy-based penalty & refund estimate before submitting for operations approval.
            </p>
          </div>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

        {estimate && (
          <div className="space-y-4">
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {estimate.breakdown.map((b) => (
                <div key={b.bookingItemId} className="p-4 flex flex-wrap justify-between gap-2 text-sm bg-slate-50/60">
                  <div>
                    <span className="uppercase text-[10px] font-bold text-slate-500">{b.category} · {formatDate(b.travelDate)}</span>
                    <p className="font-bold text-[#0B1F3A]">{b.productName}</p>
                    <p className="text-xs text-amber-700 mt-0.5">{b.policyNote}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-rose-600 font-semibold">Penalty: ${b.penaltyUsd.toFixed(2)}</p>
                    <p className="text-emerald-700 font-bold">Refund: ${b.refundUsd.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-400">Estimated Penalty</span>
                <p className="font-display text-xl font-extrabold text-rose-600">
                  {formatMoney(estimate.totalPenaltyDisplay, estimate.currency)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-400">Estimated Refund</span>
                <p className="font-display text-xl font-extrabold text-emerald-700">
                  {formatMoney(estimate.totalRefundDisplay, estimate.currency)}
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Cancellation Reason
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="input-field mt-1.5 font-normal">
              <option>Change of travel plans</option>
              <option>Flight cancelled or rescheduled</option>
              <option>Medical or personal emergency</option>
              <option>Duplicate booking</option>
              <option>Found an alternative rate</option>
            </select>
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Additional Notes (Optional)
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field mt-1.5 font-normal" placeholder="Any details for our operations team..." />
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Link to={`/bookings/${ref}`} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">
              Keep Booking
            </Link>
            <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer disabled:opacity-60">
              {submitting ? 'Submitting...' : 'Submit Cancellation Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

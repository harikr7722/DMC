import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Printer } from 'lucide-react';
import { CheckoutStepper } from '../components/CheckoutStepper';
import { apiRequest } from '../lib/api';
import { formatDate, formatMoney } from '../lib/format';
import type { Booking } from '../types';

export function BookingConfirmPage() {
  const { ref } = useParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ref) return;
    apiRequest<{ booking: Booking }>(`/bookings/${ref}`)
      .then((res) => setBooking(res.booking))
      .finally(() => setLoading(false));
  }, [ref]);

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">Loading confirmation...</div>;
  if (!booking) return <div className="max-w-4xl mx-auto px-4 py-16 text-center font-bold">Booking not found.</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <CheckoutStepper activeStep={5} />

      <div className="card-surface overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B1F3A] to-[#1D3E6B] text-white p-8 text-center">
          <div className="h-16 w-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
            <CheckCircle2 className="h-9 w-9 text-white" />
          </div>
          <h1 className="font-display text-3xl font-extrabold">Booking Confirmed!</h1>
          <p className="text-slate-200 mt-2 text-sm">
            Confirmation & QR e-vouchers have been sent to <strong>{booking.customer.email}</strong>
          </p>
          <div className="inline-flex items-center gap-3 mt-5 px-5 py-2.5 rounded-2xl bg-white/10 border border-white/20">
            <span className="text-xs uppercase tracking-wider text-amber-300 font-semibold">Booking Reference</span>
            <span className="font-display text-xl font-extrabold tracking-wide">{booking.bookingReference}</span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="bg-slate-50 rounded-xl p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Lead Customer</span>
              <p className="font-semibold text-[#0B1F3A] mt-0.5">
                {booking.customer.firstName} {booking.customer.lastName}
              </p>
              <p className="text-xs text-slate-500">{booking.customer.phone}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Payment Status</span>
              <p className="font-semibold text-emerald-700 mt-0.5 capitalize">{booking.paymentStatus}</p>
              <p className="text-xs text-slate-500">{booking.payments[0]?.providerRef}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <span className="text-[11px] font-bold uppercase text-slate-400">Total Paid</span>
              <p className="font-display text-xl font-extrabold text-[#0B1F3A] mt-0.5">
                {formatMoney(booking.totalDisplay, booking.currency)}
              </p>
            </div>
          </div>

          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Confirmed Services & E-Vouchers</h2>
          <div className="space-y-3">
            {booking.items.map((item) => (
              <div key={item.id} className="border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#0B1F3A]/8 text-[#0B1F3A] text-[10px] font-bold uppercase">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">Supplier Ref: <strong>{item.supplierBookingRef}</strong></span>
                  </div>
                  <p className="font-display font-bold text-[#0B1F3A] mt-1">{item.productName}</p>
                  <p className="text-xs text-slate-500">{item.subtitle}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Service Date: {formatDate(item.travelDate)}
                    {item.endDate ? ` → ${formatDate(item.endDate)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">Voucher</span>
                    <span className="text-xs font-bold text-[#0B1F3A]">{item.voucherCode}</span>
                  </div>
                  <a
                    href={`/api/vouchers/${item.voucherCode}/html`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" /> E-Voucher <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <Link to={`/bookings/${booking.bookingReference}`} className="text-sm font-semibold text-[#0B1F3A] hover:underline">
              View Full Booking Details
            </Link>
            <div className="flex gap-3">
              <Link to="/bookings" className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#0B1F3A]">
                My Bookings
              </Link>
              <Link to="/" className="btn-accent px-5 py-2.5 text-sm">
                Book Another Trip
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

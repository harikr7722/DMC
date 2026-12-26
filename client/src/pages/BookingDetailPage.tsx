import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ExternalLink, Printer } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { apiRequest } from '../lib/api';
import { formatDate, formatMoney, statusColor } from '../lib/format';
import type { Booking } from '../types';

export function BookingDetailPage() {
  const { ref } = useParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ref) return;
    apiRequest<{ booking: Booking }>(`/bookings/${ref}`)
      .then((res) => setBooking(res.booking))
      .finally(() => setLoading(false));
  }, [ref]);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500">Loading booking...</div>;
  if (!booking) return <div className="max-w-5xl mx-auto px-4 py-16 text-center font-bold text-[#0B1F3A]">Booking reference not found.</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link to="/bookings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A]">
        <ArrowLeft className="h-4 w-4" /> Back to My Bookings
      </Link>

      <div className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Booking Dossier</span>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A]">{booking.bookingReference}</h1>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase ${statusColor(booking.status)}`}>
              {booking.status.replace(/_/g, ' ')}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Booked on {formatDate(booking.createdAt)} · Payment: {booking.paymentStatus}</p>
        </div>
        <div className="flex gap-3">
          {booking.status !== 'cancelled' && (
            <Link
              to={`/bookings/${booking.bookingReference}/cancel`}
              className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 inline-flex items-center gap-1.5"
            >
              <AlertTriangle className="h-3.5 w-3.5" /> Request Cancellation
            </Link>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Booked Services</h2>
        {booking.items.map((item) => (
          <div key={item.id} className="card-surface p-5 flex flex-col sm:flex-row gap-5">
            <ImageWithFallback src={item.image} alt={item.productName} className="sm:w-44 h-32 rounded-xl object-cover shrink-0" />
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#0B1F3A]/8 text-[#0B1F3A] text-[10px] font-bold uppercase">
                    {item.category}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusColor(item.status)}`}>
                    {item.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="text-xs text-slate-500">Supplier Ref: <strong>{item.supplierBookingRef}</strong></span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{item.productName}</h3>
              <p className="text-xs text-slate-600">{item.subtitle}</p>
              <p className="text-xs text-slate-500">
                Date: {formatDate(item.travelDate)}{item.endDate ? ` → ${formatDate(item.endDate)}` : ''} · {item.destinationName}
              </p>
              <p className="text-[11px] text-amber-800">{item.cancellationPolicy}</p>

              <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="font-display font-extrabold text-[#0B1F3A]">
                  {formatMoney(item.totalDisplay, booking.currency)} <span className="text-xs font-normal text-slate-400">(incl. tax)</span>
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/vouchers/${item.voucherCode}/html`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" /> Open E-Voucher ({item.voucherCode}) <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Customer & Payment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-2 text-sm">
          <h3 className="font-display font-bold text-[#0B1F3A] mb-2">Customer & Passengers</h3>
          <p><strong>Lead:</strong> {booking.customer.firstName} {booking.customer.lastName}</p>
          <p><strong>Email:</strong> {booking.customer.email}</p>
          <p><strong>Phone:</strong> {booking.customer.phone}</p>
          {booking.specialRequests && (
            <p className="text-xs bg-slate-50 rounded-lg p-3 mt-2 text-slate-600">
              <strong>Special Requests:</strong> {booking.specialRequests}
            </p>
          )}
        </div>
        <div className="card-surface p-6 space-y-2 text-sm">
          <h3 className="font-display font-bold text-[#0B1F3A] mb-2">Payment Breakdown</h3>
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatMoney(booking.subtotalSellingDisplay, booking.currency)}</span>
          </div>
          {booking.discountDisplay > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Promo ({booking.promoCode})</span>
              <span>−{formatMoney(booking.discountDisplay, booking.currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>Taxes & Fees</span>
            <span>{formatMoney(booking.taxDisplay, booking.currency)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-200 font-display font-extrabold text-lg text-[#0B1F3A]">
            <span>Total Paid</span>
            <span>{formatMoney(booking.totalDisplay, booking.currency)}</span>
          </div>
          {booking.payments[0] && (
            <p className="text-[11px] text-slate-400 pt-1">
              {booking.payments[0].provider} · Ref {booking.payments[0].providerRef}
              {booking.payments[0].cardLast4 ? ` · •••• ${booking.payments[0].cardLast4}` : ''}
            </p>
          )}
        </div>
      </div>

      {booking.cancellationRequests.length > 0 && (
        <div className="card-surface p-6">
          <h3 className="font-display font-bold text-[#0B1F3A] mb-3">Cancellation Requests</h3>
          <div className="space-y-2">
            {booking.cancellationRequests.map((c) => (
              <div key={c.id} className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold text-amber-900">{c.reason}</p>
                  {c.notes && <p className="text-xs text-amber-800">{c.notes}</p>}
                  <p className="text-xs text-amber-700 mt-1">
                    Estimated Refund: ${c.estimatedRefundUsd.toFixed(2)} · Penalty: ${c.estimatedPenaltyUsd.toFixed(2)}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border uppercase h-fit ${statusColor(c.status)}`}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

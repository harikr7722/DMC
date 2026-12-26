import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Headphones, Mail, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDate, statusColor } from '../lib/format';

export function SupportPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user ? `${user.firstName} ${user.lastName}` : '',
    email: user?.email || '',
    bookingReference: '',
    category: 'Booking Modification',
    subject: '',
    message: '',
  });
  const [createdRef, setCreatedRef] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Array<{ id: string; ticket_number: string; subject: string; category: string; status: string; created_at: string }>>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ tickets: typeof tickets }>('/support/tickets')
      .then((res) => setTickets(res.tickets))
      .catch(() => {});
  }, [user, createdRef]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ ticket: { ticketNumber: string } }>('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setCreatedRef(res.ticket.ticketNumber);
    setForm((p) => ({ ...p, subject: '', message: '', bookingReference: '' }));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-600">24/7 Operations Desk</span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0B1F3A] mt-1">Contact & Concierge Support</h1>
        <p className="text-sm text-slate-500 mt-2">
          Assistance with hotel check-in, flight delays for airport transfers, ticket reissues, or cancellation inquiries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { icon: Phone, title: '24/7 Hotline', value: '+971 4 550 8900', sub: 'Immediate arrival & transfer support' },
          { icon: Mail, title: 'Concierge Email', value: 'support@solaradmc.com', sub: 'Replies within 2 business hours' },
          { icon: Clock, title: 'Operations Hours', value: '365 Days / 24h', sub: 'Global timezone desk coverage' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="card-surface p-5 flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{c.title}</p>
                <p className="font-display font-bold text-[#0B1F3A]">{c.value}</p>
                <p className="text-xs text-slate-500">{c.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-7 card-surface p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
            <Headphones className="h-5 w-5 text-amber-600" /> Submit a Support Ticket
          </h2>
          {createdRef && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Ticket <strong>{createdRef}</strong> created! Our operations team will respond shortly.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Full Name *
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field mt-1 font-normal" />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Email *
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field mt-1 font-normal" />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field mt-1 font-normal">
                <option>Booking Modification</option>
                <option>Transfer Flight Update</option>
                <option>Refund & Cancellation</option>
                <option>E-Voucher Issue</option>
                <option>General Inquiry</option>
              </select>
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Booking Ref (Optional)
              <input value={form.bookingReference} onChange={(e) => setForm({ ...form, bookingReference: e.target.value })} placeholder="SLR-DEMO99" className="input-field mt-1 font-normal" />
            </label>
          </div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Subject *
            <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field mt-1 font-normal" />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Message *
            <textarea required rows={4} minLength={10} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field mt-1 font-normal" />
          </label>
          <button type="submit" className="btn-accent px-6 py-2.5 text-sm cursor-pointer">Submit Ticket</button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <div className="card-surface p-6 space-y-3">
            <h3 className="font-display font-bold text-[#0B1F3A]">Frequently Asked Questions</h3>
            {[
              ['How do I receive my hotel & activity vouchers?', 'Immediately after payment, printable QR e-vouchers are issued for every service and stored under My Bookings.'],
              ['Can I book hotel, transfer & tours together?', 'Yes! Our unified shopping cart merges all three categories under one reference and promo code.'],
              ['What happens if my flight arrives late?', 'Provide your flight number during transfer booking. Drivers track live arrivals with 60 minutes free wait time.'],
            ].map(([q, a]) => (
              <div key={q} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                <p className="text-sm font-semibold text-[#0B1F3A]">{q}</p>
                <p className="text-xs text-slate-500 mt-1">{a}</p>
              </div>
            ))}
          </div>

          {tickets.length > 0 && (
            <div className="card-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-[#0B1F3A]">Your Recent Tickets</h3>
              {tickets.map((t) => (
                <div key={t.id} className="border border-slate-100 rounded-xl p-3 text-xs flex justify-between items-start gap-2">
                  <div>
                    <span className="font-bold text-[#0B1F3A]">{t.ticket_number}</span>
                    <p className="text-slate-700 font-medium">{t.subject}</p>
                    <p className="text-slate-400">{formatDate(t.created_at)}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusColor(t.status)}`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

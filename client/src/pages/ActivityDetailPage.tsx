import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { apiRequest, trackRecentlyViewed } from '../lib/api';
import { addDaysIso, formatMoney } from '../lib/format';
import type { ActivityItem, ActivityTicket } from '../types';

export function ActivityDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { currency } = useCurrency();
  const { addToCart } = useCart();

  const [date, setDate] = useState(searchParams.get('date') || addDaysIso(8));
  const [activity, setActivity] = useState<ActivityItem | null>(null);
  const [tickets, setTickets] = useState<ActivityTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!idOrSlug) return;
    setLoading(true);
    apiRequest<{ activity: ActivityItem; tickets: ActivityTicket[] }>(
      `/activities/${idOrSlug}?date=${date}`,
      { currencyOverride: currency }
    )
      .then((res) => {
        setActivity(res.activity);
        setTickets(res.tickets);
        const def = res.tickets.find((t) => t.isDefault) || res.tickets[0];
        if (def) {
          setSelectedTicketId(def.id);
          setSelectedSlot(def.timeSlots[0] || '09:00');
        }
        trackRecentlyViewed({
          category: 'activity',
          productId: res.activity.id,
          title: res.activity.name,
          subtitle: `${res.activity.category} · ${res.activity.destinationName}`,
          image: res.activity.images[0] ?? '',
          priceFromUsd: def?.adultSellingDisplay ?? 0,
          link: `/activities/${res.activity.slug}`,
        });
      })
      .finally(() => setLoading(false));
  }, [idOrSlug, date, currency]);

  const activeTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0];
  const estimatedSubtotal = activeTicket
    ? adults * activeTicket.adultSellingDisplay + children * activeTicket.childSellingDisplay
    : 0;

  const handleAdd = async () => {
    if (!activeTicket) return;
    setAdding(true);
    try {
      await addToCart({
        category: 'activity',
        rateOrOptionId: activeTicket.id,
        travelDate: date,
        quantity: adults + children,
        details: {
          timeSlot: selectedSlot || activeTicket.timeSlots[0],
          adults,
          children,
          ticketName: activeTicket.name,
        },
      });
    } finally {
      setAdding(false);
    }
  };

  if (loading && !activity) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-6">
        <div className="h-80 rounded-3xl bg-slate-200 animate-pulse" />
      </div>
    );
  }
  if (!activity) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <nav className="text-xs text-slate-500 mb-4 flex items-center gap-2">
        <Link to="/" className="hover:text-[#0B1F3A]">Home</Link>
        <span>/</span>
        <Link to={`/activities?destination=${activity.destinationName.toLowerCase()}`} className="hover:text-[#0B1F3A]">
          {activity.destinationName} Activities
        </Link>
        <span>/</span>
        <span className="text-[#0B1F3A] font-medium truncate">{activity.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Content */}
        <div className="lg:col-span-8 space-y-6">
          <div className="h-72 sm:h-[400px] rounded-2xl overflow-hidden border border-slate-200 relative">
            <ImageWithFallback src={activity.images[0]} alt={activity.name} className="w-full h-full object-cover" />
            {activity.badge && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-bold">
                {activity.badge}
              </span>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500 mb-2">
              <span className="uppercase tracking-wider text-amber-700">{activity.category}</span>
              <span>·</span>
              <span className="uppercase">{activity.tourType}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {activity.durationHours} hours</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-slate-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {activity.rating.toFixed(2)} ({activity.reviewCount} reviews)
              </span>
            </div>
            <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A]">{activity.name}</h1>
            <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
              <MapPin className="h-4 w-4" /> Meeting Point: {activity.meetingPoint}
            </p>
          </div>

          <div className="card-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">About This Experience</h2>
            <p className="text-slate-600 text-sm leading-relaxed">{activity.description}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {(activity.highlights ?? []).map((hl) => (
                <div key={hl} className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-xs font-semibold text-[#0B1F3A]">
                  ✦ {hl}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="card-surface p-5">
              <h3 className="font-display font-bold text-[#0B1F3A] mb-3">What’s Included</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {activity.inclusions.map((i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" /> {i}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-surface p-5">
              <h3 className="font-display font-bold text-[#0B1F3A] mb-3">What’s Excluded</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {(activity.exclusions ?? []).map((e) => (
                  <li key={e} className="flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" /> {e}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card-surface p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" /> {activity.cancellationPolicy}
            </span>
            <span>Child age band: {activity.childAgeMin}–{activity.childAgeMax} yrs · {activity.ageRestriction}</span>
          </div>
        </div>

        {/* Right Sticky Booking Widget */}
        <aside className="lg:col-span-4">
          <div className="card-surface p-6 sticky top-20 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Instant E-Voucher</span>
              <Ticket className="h-4 w-4 text-[#0B1F3A]" />
            </div>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Select Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field mt-1.5 font-normal"
              />
            </label>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Ticket Category
              </span>
              <div className="space-y-2">
                {tickets.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => {
                      setSelectedTicketId(tk.id);
                      setSelectedSlot(tk.timeSlots[0] || '09:00');
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      activeTicket?.id === tk.id
                        ? 'border-[#0B1F3A] bg-[#0B1F3A]/5'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold text-sm text-[#0B1F3A]">{tk.name}</span>
                      <span className="font-bold text-sm text-[#0B1F3A]">
                        {formatMoney(tk.adultSellingDisplay, currency)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{tk.description}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Child: {formatMoney(tk.childSellingDisplay, currency)} · {tk.dailyCapacity} left
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {activeTicket && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Time Slot
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeTicket.timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        selectedSlot === slot
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Adults
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={adults}
                  onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                  className="input-field mt-1 font-normal"
                />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Children
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={children}
                  onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                  className="input-field mt-1 font-normal"
                />
              </label>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">Estimated Total (excl. tax)</span>
              <span className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                {formatMoney(estimatedSubtotal, currency)}
              </span>
            </div>

            <button
              type="button"
              disabled={adding || !activeTicket}
              onClick={handleAdd}
              className="btn-accent w-full py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShoppingBag className="h-4 w-4" />
              {adding ? 'Adding...' : 'Add Activity to Cart'}
            </button>
            <p className="text-[11px] text-center text-slate-400">Supplied by {activity.supplierName}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

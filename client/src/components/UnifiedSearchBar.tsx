import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Car,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { addDaysIso } from '../lib/format';
import type { RoomOccupancy } from '../types';

type Tab = 'hotels' | 'transfers' | 'activities';

const DEST_OPTIONS = [
  'Dubai',
  'Maldives',
  'Singapore',
  'Bali',
  'Paris',
  'Tokyo',
];

export function UnifiedSearchBar({
  defaultTab = 'hotels',
  compact = false,
  initialDestination = 'Dubai',
}: {
  defaultTab?: Tab;
  compact?: boolean;
  initialDestination?: string;
}) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [destination, setDestination] = useState(initialDestination);

  // Hotel state
  const [checkIn, setCheckIn] = useState(addDaysIso(7));
  const [checkOut, setCheckOut] = useState(addDaysIso(10));
  const [rooms, setRooms] = useState<RoomOccupancy[]>([{ adults: 2, children: 0, childAges: [] }]);
  const [guestOpen, setGuestOpen] = useState(false);

  // Transfer state
  const [tripType, setTripType] = useState<'one_way' | 'return'>('one_way');
  const [pickupDate, setPickupDate] = useState(addDaysIso(7));
  const [pickupTime, setPickupTime] = useState('14:00');
  const [passengers, setPassengers] = useState(2);

  // Activity state
  const [actDate, setActDate] = useState(addDaysIso(8));
  const [actAdults, setActAdults] = useState(2);
  const [actChildren, setActChildren] = useState(0);

  const totalAdults = rooms.reduce((s, r) => s + r.adults, 0);
  const totalChildren = rooms.reduce((s, r) => s + r.children, 0);

  const updateRoom = (idx: number, patch: Partial<RoomOccupancy>) => {
    setRooms((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const next = { ...r, ...patch };
        if (patch.children !== undefined) {
          const ages = [...next.childAges];
          while (ages.length < patch.children) ages.push(6);
          next.childAges = ages.slice(0, patch.children);
        }
        return next;
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'hotels') {
      const qs = new URLSearchParams({
        destination,
        checkIn,
        checkOut,
        rooms: JSON.stringify(rooms),
      });
      navigate(`/hotels?${qs.toString()}`);
    } else if (tab === 'transfers') {
      const qs = new URLSearchParams({
        destination,
        tripType,
        pickupDate,
        pickupTime,
        passengers: String(passengers),
      });
      navigate(`/transfers/results?${qs.toString()}`);
    } else {
      const qs = new URLSearchParams({
        destination,
        date: actDate,
        adults: String(actAdults),
        children: String(actChildren),
      });
      navigate(`/activities?${qs.toString()}`);
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: typeof Building2 }> = [
    { id: 'hotels', label: 'Hotels', icon: Building2 },
    { id: 'transfers', label: 'Transfers', icon: Car },
    { id: 'activities', label: 'Activities', icon: Sparkles },
  ];

  return (
    <div className={`bg-white rounded-2xl shadow-xl border border-slate-200/80 ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
      {/* Product Category Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
        {tab === 'transfers' && (
          <div className="ml-auto flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTripType('one_way')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                tripType === 'one_way' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'
              }`}
            >
              One-Way
            </button>
            <button
              type="button"
              onClick={() => setTripType('return')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                tripType === 'return' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'
              }`}
            >
              Return (Save up to 12%)
            </button>
          </div>
        )}
      </div>

      {/* Form Grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {/* Destination */}
        <div className={tab === 'hotels' ? 'md:col-span-3' : 'md:col-span-4'}>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Destination
          </label>
          <div className="relative">
            <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              list="solara-destinations"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="City, airport or resort"
              className="input-field pl-9"
            />
            <datalist id="solara-destinations">
              {DEST_OPTIONS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Hotels Inputs */}
        {tab === 'hotels' && (
          <>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Check-in
              </label>
              <div className="relative">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="input-field pl-9"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Check-out
              </label>
              <input
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => setCheckOut(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="md:col-span-3 relative">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Rooms & Guests
              </label>
              <button
                type="button"
                onClick={() => setGuestOpen((o) => !o)}
                className="input-field text-left flex items-center gap-2 cursor-pointer"
              >
                <Users className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate font-medium">
                  {rooms.length} Room{rooms.length > 1 ? 's' : ''} · {totalAdults} Adult{totalAdults > 1 ? 's' : ''}
                  {totalChildren > 0 ? `, ${totalChildren} Child` : ''}
                </span>
              </button>

              {guestOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setGuestOpen(false)} />
                  <div className="absolute left-0 right-0 md:w-80 md:right-auto mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 z-30 space-y-4">
                    {rooms.map((rm, idx) => (
                      <div key={idx} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#0B1F3A] uppercase tracking-wider">
                            Room {idx + 1}
                          </span>
                          {rooms.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setRooms((p) => p.filter((_, i) => i !== idx))}
                              className="text-xs text-rose-600 font-medium cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span>Adults</span>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => updateRoom(idx, { adults: Math.max(1, rm.adults - 1) })}
                              className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center font-semibold">{rm.adults}</span>
                            <button
                              type="button"
                              onClick={() => updateRoom(idx, { adults: Math.min(6, rm.adults + 1) })}
                              className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span>Children (0–17)</span>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => updateRoom(idx, { children: Math.max(0, rm.children - 1) })}
                              className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center font-semibold">{rm.children}</span>
                            <button
                              type="button"
                              onClick={() => updateRoom(idx, { children: Math.min(4, rm.children + 1) })}
                              className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        {rm.children > 0 && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {rm.childAges.map((age, aIdx) => (
                              <label key={aIdx} className="text-[11px] text-slate-500">
                                Child {aIdx + 1} age
                                <select
                                  value={age}
                                  onChange={(e) => {
                                    const nextAges = [...rm.childAges];
                                    nextAges[aIdx] = Number(e.target.value);
                                    updateRoom(idx, { childAges: nextAges });
                                  }}
                                  className="mt-0.5 w-full border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800"
                                >
                                  {Array.from({ length: 18 }).map((_, n) => (
                                    <option key={n} value={n}>
                                      {n} yrs
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-1">
                      {rooms.length < 4 ? (
                        <button
                          type="button"
                          onClick={() => setRooms((p) => [...p, { adults: 2, children: 0, childAges: [] }])}
                          className="text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                        >
                          + Add another room
                        </button>
                      ) : <span />}
                      <button
                        type="button"
                        onClick={() => setGuestOpen(false)}
                        className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* Transfers Inputs */}
        {tab === 'transfers' && (
          <>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Pickup Date
              </label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Pickup Time
              </label>
              <input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Passengers
              </label>
              <input
                type="number"
                min={1}
                max={16}
                value={passengers}
                onChange={(e) => setPassengers(Math.max(1, Number(e.target.value)))}
                className="input-field"
              />
            </div>
          </>
        )}

        {/* Activities Inputs */}
        {tab === 'activities' && (
          <>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Experience Date
              </label>
              <input
                type="date"
                value={actDate}
                onChange={(e) => setActDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Adults
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={actAdults}
                onChange={(e) => setActAdults(Math.max(1, Number(e.target.value)))}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Children
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={actChildren}
                onChange={(e) => setActChildren(Math.max(0, Number(e.target.value)))}
                className="input-field"
              />
            </div>
          </>
        )}

        {/* Search CTA */}
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full btn-accent py-2.5 px-4 flex items-center justify-center gap-2 text-sm shadow-md cursor-pointer"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>
      </form>
    </div>
  );
}

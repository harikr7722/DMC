import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Car, Clock, Plane, ShieldCheck, Users } from 'lucide-react';
import { addDaysIso } from '../lib/format';

export function TransferSearchPage() {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('Dubai');
  const [transferType, setTransferType] = useState('airport');
  const [serviceMode, setServiceMode] = useState('');
  const [tripType, setTripType] = useState<'one_way' | 'return'>('one_way');
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [pickupDate, setPickupDate] = useState(addDaysIso(7));
  const [pickupTime, setPickupTime] = useState('14:00');
  const [returnDate, setReturnDate] = useState(addDaysIso(12));
  const [returnTime, setReturnTime] = useState('11:00');
  const [passengers, setPassengers] = useState(2);
  const [luggage, setLuggage] = useState(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      destination,
      transferType,
      serviceMode,
      tripType,
      pickupLocation,
      dropoffLocation,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      passengers: String(passengers),
      luggage: String(luggage),
    });
    navigate(`/transfers/results?${qs.toString()}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-[#0B1F3A] text-white py-14 sm:py-20 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1600&q=80"
          alt="Private chauffeur transfer"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold mb-3">
            Airport, Intercity & Chauffeur Transfers
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Seamless Door-to-Door Transfers
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl text-sm sm:text-base">
            Flight-tracked pickups, meet & greet signboards, private luxury sedans, SUVs, speedboats, and value shared shuttles.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 bg-white text-slate-900 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'airport', label: 'Airport Transfer' },
                  { id: 'hotel', label: 'Hotel Transfer' },
                  { id: 'point_to_point', label: 'Point-to-Point' },
                  { id: 'intercity', label: 'Intercity' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTransferType(t.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      transferType === t.id ? 'bg-[#0B1F3A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTripType('one_way')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${tripType === 'one_way' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'}`}
                >
                  One-Way
                </button>
                <button
                  type="button"
                  onClick={() => setTripType('return')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${tripType === 'return' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-500'}`}
                >
                  Return
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Destination City
                <select value={destination} onChange={(e) => setDestination(e.target.value)} className="input-field mt-1.5 font-normal">
                  <option>Dubai</option>
                  <option>Maldives</option>
                  <option>Singapore</option>
                  <option>Bali</option>
                  <option>Paris</option>
                  <option>Tokyo</option>
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pickup Location
                <input
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="e.g. DXB Terminal 3"
                  className="input-field mt-1.5 font-normal"
                />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Drop-off Location
                <input
                  value={dropoffLocation}
                  onChange={(e) => setDropoffLocation(e.target.value)}
                  placeholder="e.g. Palm Jumeirah Resort"
                  className="input-field mt-1.5 font-normal"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pickup Date
                <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pickup Time
                <input type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Mode
                <select value={serviceMode} onChange={(e) => setServiceMode(e.target.value)} className="input-field mt-1.5 font-normal">
                  <option value="">Private & Shared</option>
                  <option value="private">Private Only</option>
                  <option value="shared">Shared Only</option>
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Passengers
                <input type="number" min={1} max={16} value={passengers} onChange={(e) => setPassengers(Math.max(1, Number(e.target.value)))} className="input-field mt-1.5 font-normal" />
              </label>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Luggage Bags
                <input type="number" min={0} max={20} value={luggage} onChange={(e) => setLuggage(Math.max(0, Number(e.target.value)))} className="input-field mt-1.5 font-normal" />
              </label>
            </div>

            {tripType === 'return' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Return Date
                  <input type="date" min={pickupDate} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="input-field mt-1.5 font-normal" />
                </label>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Return Time
                  <input type="time" value={returnTime} onChange={(e) => setReturnTime(e.target.value)} className="input-field mt-1.5 font-normal" />
                </label>
              </div>
            )}

            <div className="flex justify-end">
              <button type="submit" className="btn-accent px-8 py-3 text-sm inline-flex items-center gap-2 cursor-pointer">
                Search Available Vehicles <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { icon: Plane, title: 'Live Flight Monitoring', desc: 'Drivers adjust pickup time automatically when flights arrive early or delayed.' },
          { icon: Clock, title: '60-Min Free Airport Wait', desc: 'Relax through immigration and baggage claim with zero surprise waiting charges.' },
          { icon: ShieldCheck, title: 'Free Cancellation (24h)', desc: 'Full refund when cancelled at least 24 hours prior to scheduled pickup.' },
        ].map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="card-surface p-5">
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-[#0B1F3A]">{b.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{b.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 mt-8">
        <div className="card-surface p-5 flex flex-wrap items-center justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <Car className="h-6 w-6 text-[#0B1F3A]" />
            <div>
              <p className="font-semibold text-sm text-[#0B1F3A]">Save $20 on any transfer above $45</p>
              <p className="text-xs text-slate-500">Use promo code <strong>TRANSFER20</strong> in your cart.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <Users className="h-4 w-4" /> Sedans, SUVs, MPVs, Coaches & Speedboats
          </div>
        </div>
      </section>
    </div>
  );
}

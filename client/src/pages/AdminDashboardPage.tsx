import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Check,
  Database,
  Layers,
  Percent,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { formatDate, statusColor } from '../lib/format';
import type { Booking } from '../types';

type AdminTab = 'overview' | 'pricing' | 'mappings' | 'suppliers' | 'inventory' | 'promos' | 'bookings' | 'carts';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<{
    kpis: {
      bookingCount: number;
      grossRevenueUsd: number;
      totalMarginUsd: number;
      totalDiscountsUsd: number;
      activeCarts: number;
      openTickets: number;
      pendingCancels: number;
      inventory: { hotels: number; transfers: number; activities: number };
      mappingCount: number;
    };
    byCategory: Array<{ category: string; items: number; revenue: number; margin: number }>;
  } | null>(null);

  const [rules, setRules] = useState<Array<Record<string, unknown>>>([]);
  const [mappings, setMappings] = useState<Array<Record<string, unknown>>>([]);
  const [suppliers, setSuppliers] = useState<Array<Record<string, unknown>>>([]);
  const [inventory, setInventory] = useState<{
    roomRates: Array<Record<string, unknown>>;
    transfers: Array<Record<string, unknown>>;
    activityTickets: Array<Record<string, unknown>>;
  } | null>(null);
  const [promos, setPromos] = useState<Array<Record<string, unknown>>>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cancels, setCancels] = useState<Array<Record<string, unknown>>>([]);
  const [carts, setCarts] = useState<Array<Record<string, unknown>>>([]);
  const [destinations, setDestinations] = useState<Array<{ id: string; name: string }>>([]);

  // New Markup Rule Form
  const [newRule, setNewRule] = useState({
    name: '',
    scope: 'category',
    category: 'hotel',
    destinationId: '',
    supplierId: '',
    markupType: 'percentage',
    markupValue: '14',
    priority: '60',
  });

  // New Promo Form
  const [newPromo, setNewPromo] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'percentage',
    discountValue: '12',
    minSpendUsd: '150',
  });

  const loadAll = useCallback(async () => {
    if (user?.role !== 'admin') return;
    const [ov, rl, mp, sp, inv, pr, bk, cn, ct, dl] = await Promise.all([
      apiRequest<typeof overview>('/admin/overview'),
      apiRequest<{ rules: typeof rules }>('/admin/markup-rules'),
      apiRequest<{ mappings: typeof mappings }>('/admin/mappings'),
      apiRequest<{ suppliers: typeof suppliers }>('/admin/suppliers'),
      apiRequest<typeof inventory>('/admin/inventory'),
      apiRequest<{ promoCodes: typeof promos }>('/admin/promo-codes'),
      apiRequest<{ bookings: Booking[] }>('/admin/bookings'),
      apiRequest<{ requests: typeof cancels }>('/admin/cancellations'),
      apiRequest<{ carts: typeof carts }>('/admin/carts'),
      apiRequest<{ destinations: Array<{ id: string; name: string }> }>('/admin/destinations-list'),
    ]);
    setOverview(ov);
    setRules(rl.rules);
    setMappings(mp.mappings);
    setSuppliers(sp.suppliers);
    setInventory(inv);
    setPromos(pr.promoCodes);
    setBookings(bk.bookings);
    setCancels(cn.requests);
    setCarts(ct.carts);
    setDestinations(dl.destinations);
  }, [user]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="card-surface p-10">
          <ShieldCheck className="h-10 w-10 text-amber-600 mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Admin Access Required</h1>
          <p className="text-sm text-slate-500 mt-1">Sign in with <strong>admin@solaradmc.com / Admin@123</strong> to open the Back-Office Console.</p>
          <Link to="/auth" className="btn-accent inline-block mt-5 px-6 py-2.5 text-sm">Sign In as Admin</Link>
        </div>
      </div>
    );
  }

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/markup-rules', {
      method: 'POST',
      body: JSON.stringify({
        name: newRule.name,
        scope: newRule.scope,
        category: newRule.scope === 'category' ? newRule.category : null,
        destinationId: newRule.scope === 'destination' ? newRule.destinationId || null : null,
        supplierId: newRule.scope === 'supplier' ? newRule.supplierId || null : null,
        markupType: newRule.markupType,
        markupValue: Number(newRule.markupValue),
        priority: Number(newRule.priority),
      }),
    });
    setNewRule({ name: '', scope: 'category', category: 'hotel', destinationId: '', supplierId: '', markupType: 'percentage', markupValue: '14', priority: '60' });
    loadAll();
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/promo-codes', {
      method: 'POST',
      body: JSON.stringify({
        code: newPromo.code,
        title: newPromo.title,
        description: newPromo.description,
        discountType: newPromo.discountType,
        discountValue: Number(newPromo.discountValue),
        minSpendUsd: Number(newPromo.minSpendUsd),
      }),
    });
    setNewPromo({ code: '', title: '', description: '', discountType: 'percentage', discountValue: '12', minSpendUsd: '150' });
    loadAll();
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'pricing', label: 'Markup Rules', icon: Percent },
    { id: 'mappings', label: 'Product Mapping', icon: Layers },
    { id: 'suppliers', label: 'Suppliers', icon: Database },
    { id: 'inventory', label: 'Inventory', icon: Database },
    { id: 'promos', label: 'Promo Codes', icon: Tag },
    { id: 'bookings', label: 'Bookings & Cancels', icon: ShieldCheck },
    { id: 'carts', label: 'Active Carts', icon: ShoppingCart },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Solara DMC Operations</span>
          <h1 className="font-display text-3xl font-extrabold text-[#0B1F3A]">Back-Office Admin Console</h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          Signed in: {user.email}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                active ? 'bg-[#0B1F3A] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Gross Revenue', value: `$${overview.kpis.grossRevenueUsd.toLocaleString()}` },
              { label: 'DMC Markup Margin', value: `$${overview.kpis.totalMarginUsd.toLocaleString()}`, accent: true },
              { label: 'Confirmed Bookings', value: overview.kpis.bookingCount },
              { label: 'Pending Cancellations', value: overview.kpis.pendingCancels },
            ].map((k) => (
              <div key={k.label} className="card-surface p-5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</span>
                <p className={`font-display text-2xl sm:text-3xl font-extrabold mt-1 ${k.accent ? 'text-emerald-700' : 'text-[#0B1F3A]'}`}>
                  {k.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card-surface p-6">
              <h2 className="font-display font-bold text-[#0B1F3A] mb-4">Revenue & Margin by Category</h2>
              <div className="space-y-3">
                {overview.byCategory.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-sm bg-slate-50 p-3 rounded-xl">
                    <div>
                      <span className="uppercase font-bold text-[#0B1F3A]">{c.category}</span>
                      <span className="text-xs text-slate-500 ml-2">{c.items} line item(s)</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-[#0B1F3A]">${Number(c.revenue).toFixed(2)}</span>
                      <span className="block text-[11px] text-emerald-700 font-semibold">Margin: ${Number(c.margin).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card-surface p-6 space-y-3 text-sm">
              <h2 className="font-display font-bold text-[#0B1F3A] mb-2">Platform Health & Inventory</h2>
              <div className="flex justify-between"><span>Master Hotels</span><strong>{overview.kpis.inventory.hotels}</strong></div>
              <div className="flex justify-between"><span>Transfer Products</span><strong>{overview.kpis.inventory.transfers}</strong></div>
              <div className="flex justify-between"><span>Activities & Attractions</span><strong>{overview.kpis.inventory.activities}</strong></div>
              <div className="flex justify-between"><span>Centralized Product Mappings</span><strong>{overview.kpis.mappingCount}</strong></div>
              <div className="flex justify-between"><span>Active / Recoverable Carts</span><strong>{overview.kpis.activeCarts}</strong></div>
              <div className="flex justify-between"><span>Open Support Tickets</span><strong>{overview.kpis.openTickets}</strong></div>
            </div>
          </div>
        </div>
      )}

      {/* PRICING & MARKUP RULES */}
      {tab === 'pricing' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateRule} className="card-surface p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <label className="md:col-span-2 text-xs font-bold text-slate-500">
              Rule Name
              <input required value={newRule.name} onChange={(e) => setNewRule({ ...newRule, name: e.target.value })} placeholder="e.g. Dubai Peak Margin" className="input-field mt-1 font-normal" />
            </label>
            <label className="text-xs font-bold text-slate-500">
              Scope
              <select value={newRule.scope} onChange={(e) => setNewRule({ ...newRule, scope: e.target.value })} className="input-field mt-1 font-normal">
                <option value="global">Global</option>
                <option value="category">Category</option>
                <option value="destination">Destination</option>
                <option value="supplier">Supplier</option>
              </select>
            </label>
            {newRule.scope === 'category' && (
              <label className="text-xs font-bold text-slate-500">
                Category
                <select value={newRule.category} onChange={(e) => setNewRule({ ...newRule, category: e.target.value })} className="input-field mt-1 font-normal">
                  <option value="hotel">Hotel</option>
                  <option value="transfer">Transfer</option>
                  <option value="activity">Activity</option>
                </select>
              </label>
            )}
            {newRule.scope === 'destination' && (
              <label className="text-xs font-bold text-slate-500">
                Destination
                <select value={newRule.destinationId} onChange={(e) => setNewRule({ ...newRule, destinationId: e.target.value })} className="input-field mt-1 font-normal">
                  <option value="">Select</option>
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
            )}
            {newRule.scope === 'supplier' && (
              <label className="text-xs font-bold text-slate-500">
                Supplier
                <select value={newRule.supplierId} onChange={(e) => setNewRule({ ...newRule, supplierId: e.target.value })} className="input-field mt-1 font-normal">
                  <option value="">Select</option>
                  {suppliers.map((s) => <option key={String(s.id)} value={String(s.id)}>{String(s.name)}</option>)}
                </select>
              </label>
            )}
            {newRule.scope === 'global' && <div />}
            <label className="text-xs font-bold text-slate-500">
              Markup ({newRule.markupType === 'percentage' ? '%' : '$'})
              <div className="flex gap-1 mt-1">
                <select value={newRule.markupType} onChange={(e) => setNewRule({ ...newRule, markupType: e.target.value })} className="border border-slate-200 rounded-lg px-1.5 text-xs">
                  <option value="percentage">%</option>
                  <option value="fixed">$</option>
                </select>
                <input required type="number" step="0.5" value={newRule.markupValue} onChange={(e) => setNewRule({ ...newRule, markupValue: e.target.value })} className="input-field font-normal" />
              </div>
            </label>
            <button type="submit" className="btn-accent py-2.5 px-4 text-xs cursor-pointer">+ Add Rule</button>
          </form>

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Rule</th>
                  <th className="p-3.5">Scope</th>
                  <th className="p-3.5">Target</th>
                  <th className="p-3.5">Value</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <tr key={String(r.id)} className="hover:bg-slate-50/60">
                    <td className="p-3.5 font-semibold text-[#0B1F3A]">{String(r.name)}</td>
                    <td className="p-3.5 uppercase text-xs font-bold text-slate-600">{String(r.scope)}</td>
                    <td className="p-3.5 text-xs text-slate-500">
                      {String(r.destination_name || r.supplier_name || r.category || r.product_id || 'All Products')}
                    </td>
                    <td className="p-3.5 font-bold text-emerald-700">
                      {r.markup_type === 'percentage' ? `${r.markup_value}%` : `$${r.markup_value}`}
                    </td>
                    <td className="p-3.5 text-xs">{String(r.priority)}</td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/admin/markup-rules/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isActive: !r.is_active }),
                          });
                          loadAll();
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase cursor-pointer ${r.is_active ? statusColor('active') : statusColor('inactive')}`}
                      >
                        {r.is_active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/admin/markup-rules/${r.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCT MAPPINGS */}
      {tab === 'mappings' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Supplier Product Ref</th>
                <th className="p-3.5">Internal Master ID</th>
                <th className="p-3.5">Internal Name</th>
                <th className="p-3.5">Confidence</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mappings.map((m) => (
                <tr key={String(m.id)} className="hover:bg-slate-50/50">
                  <td className="p-3.5 uppercase text-xs font-bold text-amber-700">{String(m.category)}</td>
                  <td className="p-3.5 font-mono text-xs">{String(m.supplierProductId)}</td>
                  <td className="p-3.5 font-mono text-xs text-slate-500">{String(m.internalProductId)}</td>
                  <td className="p-3.5 font-semibold text-[#0B1F3A]">{String(m.internalProductName)}</td>
                  <td className="p-3.5 text-xs">{(Number(m.confidenceScore) * 100).toFixed(0)}%</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusColor(String(m.status))}`}>
                      {String(m.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SUPPLIERS */}
      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suppliers.map((s) => (
            <div key={String(s.id)} className="card-surface p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-[#0B1F3A]">{String(s.name)}</span>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-600">{String(s.type)}</span>
                </div>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{String(s.code)} · {String(s.api_endpoint)}</p>
                <p className="text-xs text-slate-500 mt-2">{String(s.notes || '')}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Categories: <strong>{(s.categories as string[]).join(', ')}</strong> · Avg Latency: {String(s.avg_latency_ms)}ms
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const next = s.status === 'active' ? 'paused' : 'active';
                  await apiRequest(`/admin/suppliers/${s.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status: next }),
                  });
                  loadAll();
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase cursor-pointer ${statusColor(String(s.status))}`}
              >
                {String(s.status)}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* DIRECT INVENTORY */}
      {tab === 'inventory' && inventory && (
        <div className="card-surface overflow-x-auto">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-display font-bold text-[#0B1F3A]">Hotel Room Rates & Live Allotment</h2>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">Hotel</th>
                <th className="p-3">Room / Plan</th>
                <th className="p-3">Supplier</th>
                <th className="p-3">Net USD</th>
                <th className="p-3">Allotment</th>
                <th className="p-3 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.roomRates.map((rt) => (
                <tr key={String(rt.id)}>
                  <td className="p-3 font-semibold text-[#0B1F3A]">{String(rt.hotel_name)}</td>
                  <td className="p-3 text-xs">{String(rt.room_name)} · {String(rt.board_basis)}</td>
                  <td className="p-3 text-xs text-slate-500">{String(rt.supplier_name)}</td>
                  <td className="p-3 font-bold">${Number(rt.net_price_usd).toFixed(2)}</td>
                  <td className="p-3 text-xs font-semibold">{String(rt.rooms_available)} rms</td>
                  <td className="p-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/admin/inventory/room-rate/${rt.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ roomsAvailable: Number(rt.rooms_available) + 1 }),
                        });
                        loadAll();
                      }}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                    >
                      +1 Rm
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PROMO CODES */}
      {tab === 'promos' && (
        <div className="space-y-6">
          <form onSubmit={handleCreatePromo} className="card-surface p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <input required placeholder="CODE20" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })} className="input-field uppercase font-bold" />
            <input required placeholder="Title" value={newPromo.title} onChange={(e) => setNewPromo({ ...newPromo, title: e.target.value })} className="input-field" />
            <input required placeholder="Description" value={newPromo.description} onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })} className="input-field md:col-span-2" />
            <input required type="number" placeholder="Value" value={newPromo.discountValue} onChange={(e) => setNewPromo({ ...newPromo, discountValue: e.target.value })} className="input-field" />
            <button type="submit" className="btn-accent py-2.5 text-xs cursor-pointer">+ Create Promo</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {promos.map((p) => (
              <div key={String(p.id)} className="card-surface p-5 flex justify-between items-start gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded bg-amber-400 text-[#0B1F3A] text-xs font-extrabold">{String(p.code)}</span>
                  <p className="font-bold text-[#0B1F3A] mt-2">{String(p.title)}</p>
                  <p className="text-xs text-slate-500">{String(p.description)}</p>
                  <p className="text-[11px] text-slate-400 mt-1">Used: {String(p.used_count)} / {String(p.usage_limit)} · Min spend: ${String(p.min_spend_usd)}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/promo-codes/${p.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ isActive: !p.is_active }),
                    });
                    loadAll();
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase cursor-pointer ${p.is_active ? statusColor('active') : statusColor('inactive')}`}
                >
                  {p.is_active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOOKINGS & CANCELLATIONS */}
      {tab === 'bookings' && (
        <div className="space-y-6">
          {cancels.length > 0 && (
            <div className="card-surface p-5 space-y-3">
              <h2 className="font-display font-bold text-[#0B1F3A]">Cancellation Queue</h2>
              {cancels.map((c) => (
                <div key={String(c.id)} className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-bold text-[#0B1F3A]">{String(c.booking_reference)}</span> · {String(c.reason)}
                    <p className="text-xs text-amber-800">Refund: ${Number(c.estimated_refund_usd).toFixed(2)} · Penalty: ${Number(c.estimated_penalty_usd).toFixed(2)}</p>
                  </div>
                  {c.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/admin/cancellations/${c.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'approve' }) });
                          loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/admin/cancellations/${c.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'reject' }) });
                          loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  ) : (
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusColor(String(c.status))}`}>{String(c.status)}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="card-surface overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Ref</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5">Net USD</th>
                  <th className="p-3.5">Markup USD</th>
                  <th className="p-3.5">Total USD</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3.5 font-bold text-[#0B1F3A]">
                      <Link to={`/bookings/${b.bookingReference}`} className="hover:underline">{b.bookingReference}</Link>
                    </td>
                    <td className="p-3.5 text-xs">{b.customer.firstName} {b.customer.lastName}</td>
                    <td className="p-3.5 text-xs">{b.items.length}</td>
                    <td className="p-3.5 text-xs">${(b.subtotalNetUsd ?? 0).toFixed(2)}</td>
                    <td className="p-3.5 text-xs font-bold text-emerald-700">${(b.totalMarkupUsd ?? 0).toFixed(2)}</td>
                    <td className="p-3.5 font-bold">${b.totalUsd.toFixed(2)}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusColor(b.status)}`}>
                        {b.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIVE / ABANDONED CARTS */}
      {tab === 'carts' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3.5">Cart ID</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Items</th>
                <th className="p-3.5">Est. Value USD</th>
                <th className="p-3.5">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {carts.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">No active carts right now.</td></tr>
              ) : (
                carts.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="p-3.5 font-mono text-xs">{String(c.id)}</td>
                    <td className="p-3.5 text-xs">{String(c.customer_email || 'Anonymous guest')}</td>
                    <td className="p-3.5 text-xs font-bold">{String(c.item_count)}</td>
                    <td className="p-3.5 font-bold">${Number(c.value_usd).toFixed(2)}</td>
                    <td className="p-3.5 text-xs text-slate-500">{formatDate(String(c.updated_at))}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

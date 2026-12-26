import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  Car,
  CheckCircle2,
  Compass,
  Globe,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { cart, toast } = useCart();
  const { currency, setCurrency, currencies } = useCurrency();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/destinations', label: 'Destinations', icon: Globe },
    { to: '/hotels', label: 'Hotels', icon: Building2 },
    { to: '/transfers', label: 'Transfers', icon: Car },
    { to: '/activities', label: 'Activities', icon: Sparkles },
  ];

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      {/* Top Announcement Bar */}
      <div className="bg-[#071426] text-slate-200 text-xs py-2 px-4 hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
            Bundle Hotel + Transfer + Activities in one checkout & save 15% with code{' '}
            <strong className="text-amber-300 tracking-wide">BUNDLE15</strong>
          </p>
          <div className="flex items-center gap-4 text-slate-300">
            <Link to="/bookings" className="hover:text-white transition-colors">
              My Bookings
            </Link>
            <Link to="/support" className="hover:text-white transition-colors">
              24/7 Support
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#0B1F3A] to-[#1D3E6B] flex items-center justify-center shadow-sm">
              <Compass className="h-5 w-5 text-amber-400" />
            </div>
            <div className="leading-none">
              <span className="font-display font-extrabold text-lg tracking-tight text-[#0B1F3A]">
                Solara<span className="text-amber-600">DMC</span>
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 mt-0.5">
                Travel Engine
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0B1F3A]/6 text-[#0B1F3A] font-semibold'
                      : 'text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isActive ? 'bg-amber-100 text-amber-900' : 'text-amber-700 hover:bg-amber-50'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </NavLink>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Currency Switcher */}
            <label className="hidden sm:flex items-center gap-1 border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50/70">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                aria-label="Select currency"
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </label>

            {/* Cart Button */}
            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#0B1F3A]/30 hover:bg-slate-50 transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-[#0B1F3A]" />
              <span className="hidden sm:inline text-sm font-semibold text-[#0B1F3A]">Cart</span>
              {(cart?.itemCount ?? 0) > 0 && (
                <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-amber-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {cart?.itemCount}
                </span>
              )}
            </Link>

            {/* User Auth Menu */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#132C4E] transition-colors cursor-pointer"
                >
                  <span className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold">
                    {user.firstName[0]}
                    {user.lastName[0]}
                  </span>
                  <span className="hidden md:inline max-w-[100px] truncate">{user.firstName}</span>
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-20">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                        <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          {user.role === 'admin' ? 'DMC Admin' : `${user.loyaltyPoints} pts`}
                        </span>
                      </div>
                      <Link
                        to="/bookings"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        My Bookings
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Customer Profile
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="block px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          Back-Office Admin
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132C4E] transition-colors"
              >
                <UserIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}

            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Icon className="h-4 w-4 text-slate-500" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/bookings"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              My Bookings
            </Link>
            <Link
              to="/support"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Contact & Support
            </Link>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between px-3">
              <span className="text-xs font-medium text-slate-500">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#0B1F3A] text-slate-300 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center">
                <Compass className="h-5 w-5 text-amber-400" />
              </div>
              <span className="font-display font-extrabold text-xl text-white">
                Solara<span className="text-amber-400">DMC</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Independent destination management booking platform unifying direct hotel contracts,
              global bedbanks, private transfers, and instant-ticket attractions in a single checkout.
            </p>
            <p className="text-xs text-slate-500 mt-4">
              24/7 Operations Desk: +971 4 550 8900
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Products</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/hotels" className="hover:text-amber-300 transition-colors">Hotels & Resorts</Link></li>
              <li><Link to="/transfers" className="hover:text-amber-300 transition-colors">Airport & Private Transfers</Link></li>
              <li><Link to="/activities" className="hover:text-amber-300 transition-colors">Activities & Attractions</Link></li>
              <li><Link to="/destinations" className="hover:text-amber-300 transition-colors">Explore Destinations</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Customer Care</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/bookings" className="hover:text-amber-300 transition-colors">Manage My Bookings</Link></li>
              <li><Link to="/cart" className="hover:text-amber-300 transition-colors">Unified Shopping Cart</Link></li>
              <li><Link to="/support" className="hover:text-amber-300 transition-colors">Contact & Support</Link></li>
              <li><Link to="/auth" className="hover:text-amber-300 transition-colors">Sign In / Register</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Demo Access</h4>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-xs space-y-2">
              <p className="text-slate-200 font-semibold">Consumer Account</p>
              <p className="text-slate-400">guest@solaradmc.com / Guest@123</p>
              <p className="text-slate-200 font-semibold pt-2">Back-Office Admin</p>
              <p className="text-slate-400">admin@solaradmc.com / Admin@123</p>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} Solara DMC Technologies. All rights reserved. Original independent build.</p>
            <div className="flex items-center gap-5">
              <Link to="/support" className="hover:text-white">Terms of Service</Link>
              <Link to="/support" className="hover:text-white">Privacy Policy</Link>
              <Link to="/support" className="hover:text-white">Cancellation Policy</Link>
              <Link to="/support" className="hover:text-white">Cookie Notice</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#0B1F3A] text-white px-4 py-3 rounded-xl shadow-2xl border border-white/10 animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
          <Link to="/cart" className="ml-2 text-xs font-bold text-amber-300 underline hover:text-amber-200">
            View Cart
          </Link>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Coffee, Home, UtensilsCrossed, ShoppingBag, User, LogOut, ShieldCheck } from 'lucide-react';
import { useAuthStore, useCartStore } from '../../store';
import { IconButton } from './Buttons';

export default function AppShell({ children }) {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, name, email, role, logout } = useAuthStore();
  const cartItems = useCartStore((s) => s.items);
  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Cafes', path: '/restaurants' },
    ...(isLoggedIn ? [{ label: role === 'ADMIN' ? 'All Orders' : 'Orders', path: '/orders' }] : []),
    ...(role === 'ADMIN' ? [{ label: 'Admin', path: '/admin' }] : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--ink)] pb-24 md:pb-12">
      <header
        className={`sticky z-30 transition-all ease-cafe ${
          scrolled ? 'top-4 px-4 sm:px-6' : 'top-0 px-0'
        }`}
      >
        <div
          className={`max-w-[1200px] mx-auto flex items-center justify-between gap-4 transition-all ease-cafe ${
            scrolled
              ? 'bg-[var(--surface)] shadow-resting rounded-full px-5 py-2.5 border border-[var(--line)]'
              : 'bg-transparent px-4 sm:px-6 py-4'
          }`}
        >
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="inline-flex items-center gap-2.5 text-left"
          >
            <span className="w-10 h-10 rounded-full bg-[var(--accent)] text-[var(--ink)] inline-flex items-center justify-center">
              <Coffee size={18} strokeWidth={2} />
            </span>
            <span className="font-display text-[20px] font-extrabold tracking-tight text-[var(--ink)]">
              CafePoint
            </span>
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => navigate(link.path)}
                  className={`px-4 py-2 rounded-full text-[14px] font-semibold transition-colors ease-cafe ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--ink)]'
                      : 'text-[var(--ink)] hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {isLoggedIn && (
              <div className="relative">
                <IconButton label="Open cart" onClick={() => navigate('/cart')}>
                  <ShoppingBag size={19} strokeWidth={1.75} />
                </IconButton>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[var(--accent)] text-[var(--ink)] text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </div>
            )}

            {isLoggedIn ? (
              <div className="hidden sm:flex items-center gap-2">
                {role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="inline-flex items-center gap-1.5 h-12 px-5 rounded-full bg-[var(--cta)] text-[var(--surface)] text-[14px] font-semibold"
                  >
                    <ShieldCheck size={15} /> Admin Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { logout(); navigate('/login'); }}
                  className="inline-flex items-center gap-2 h-12 px-5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface-muted)]"
                >
                  <span className="max-w-[110px] truncate">{name || email}</span>
                  <LogOut size={15} strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[var(--cta)] text-[var(--surface)] text-[14px] font-semibold"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main>{children}</main>

      {/* Mobile floating pill nav (4 icons) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 bg-[var(--surface)] border border-[var(--line)] shadow-floating rounded-full px-2 py-1.5 flex items-center gap-1"
      >
        {[
          { icon: Home, label: 'Cafes', path: '/restaurants' },
          { icon: UtensilsCrossed, label: 'Orders', path: isLoggedIn ? '/orders' : '/login' },
          { icon: ShoppingBag, label: 'Cart', path: isLoggedIn ? '/cart' : '/login' },
          { icon: User, label: isLoggedIn ? 'Account' : 'Login', path: '/login' },
        ].map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <button
              key={item.label}
              type="button"
              aria-label={item.label}
              onClick={() => navigate(item.path)}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ease-cafe ${
                active ? 'bg-[var(--accent)] text-[var(--ink)]' : 'text-[var(--ink-soft)]'
              }`}
            >
              <Icon size={19} strokeWidth={1.75} />
            </button>
          );
        })}
      </nav>
    </div>
  );
}

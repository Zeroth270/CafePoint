import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getRestaurants, getMyCafes } from '../services/api';
import { useAuthStore } from '../store';
import AppShell from '../components/ui/AppShell';
import { PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { CategoryChip, RatingPill, StepAccordion } from '../components/ui/Controls';
import {
  MapPin, Award, UtensilsCrossed, ChefHat, Store, Search,
  Coffee, Cookie, Flame, Salad, IceCream, CupSoda, Soup, Sparkles, Clock
} from 'lucide-react';

const CATEGORIES = [
  { label: 'All', icon: Sparkles },
  { label: 'Coffee', icon: Coffee },
  { label: 'Snacks', icon: Cookie },
  { label: 'Main Course', icon: Flame },
  { label: 'Sandwiches', icon: Salad },
  { label: 'Desserts', icon: IceCream },
  { label: 'Beverages', icon: CupSoda },
  { label: 'Biryani', icon: Soup },
];

export default function RestaurantsPage() {
  const navigate = useNavigate();
  const { isLoggedIn, email, role } = useAuthStore();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const { data: restaurants = [], isLoading, error } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => getRestaurants().then((r) => r.data),
  });

  const { data: myCafes = [] } = useQuery({
    queryKey: ['myCafes', email, role],
    queryFn: () => getMyCafes().then((r) => r.data),
    enabled: isLoggedIn && role === 'RESTAURANT_OWNER',
  });

  const ownedCafeIds = new Set(myCafes.map((c) => c.id));

  const filtered = restaurants.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q) ||
      (r.address || '').toLowerCase().includes(q)
    );
  });

  return (
    <AppShell>
      {/* Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4">
        <div className="bg-[var(--accent)] rounded-[36px] p-6 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center overflow-hidden">
          <div className="md:col-span-7 order-2 md:order-1 space-y-6">
            <h1 className="text-[40px] leading-[44px] md:text-[64px] md:leading-[68px] font-extrabold text-[var(--ink)]">
              Fresh from the kitchen,{' '}
              <span className="block text-[var(--ink-soft)]">right to your table.</span>
            </h1>
            <p className="text-[16px] leading-[26px] text-[var(--ink)] max-w-[60ch]">
              Scan, order, and earn reward points that belong strictly to your favorite local café—dine-in everywhere, and home delivery on Premium venues.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <PrimaryButton
                withArrow
                onClick={() => document.getElementById('cafes-grid')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore Cafes
              </PrimaryButton>
              <SecondaryButton onClick={() => navigate(isLoggedIn ? '/orders' : '/login')}>
                {isLoggedIn ? 'My Orders' : 'Sign In'}
              </SecondaryButton>
            </div>
          </div>

          <div className="md:col-span-5 order-1 md:order-2 relative flex justify-center">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden shadow-floating border-4 border-[var(--surface)] bg-[var(--surface)]">
              <img
                src="/images/menu/veg-biryani.jpg"
                alt="Freshly prepared cafe signature dish"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-2 left-2 sm:left-4">
              <RatingPill value="4.8" count="240" />
            </div>
            <div className="absolute top-3 right-0 sm:right-2 bg-[var(--surface)] shadow-resting rounded-full px-3.5 py-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink)]">
              <Clock size={14} className="text-[var(--tag-orange-fg)]" />
              Ready in 15 min
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Chips */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 space-y-6">
        <div className="relative max-w-2xl">
          <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cafes, biryani, cold coffee..."
            aria-label="Search cafes"
            className="w-full h-[56px] pl-12 pr-6 rounded-full bg-[var(--surface)] shadow-resting text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
          {CATEGORIES.map((c) => (
            <CategoryChip
              key={c.label}
              active={activeCategory === c.label}
              onClick={() => setActiveCategory(c.label)}
            >
              {c.label}
            </CategoryChip>
          ))}
        </div>

        {/* 8-column category icon grid */}
        <div className="grid grid-cols-4 md:grid-cols-8 gap-4 pt-2">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = activeCategory === c.label;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => setActiveCategory(c.label)}
                className="flex flex-col items-center gap-2 group"
              >
                <span
                  className={`w-[72px] h-[72px] rounded-full flex items-center justify-center transition-all ease-cafe ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--ink)] shadow-resting'
                      : 'bg-[var(--surface)] text-[var(--ink)] shadow-resting group-hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  <Icon size={24} strokeWidth={1.75} />
                </span>
                <span className="text-[13px] font-semibold text-[var(--ink)]">{c.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cafes Directory */}
      <section id="cafes-grid" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-16 sm:pt-24 space-y-8">
        <div>
          <h2 className="text-[28px] leading-[34px] md:text-[40px] md:leading-[46px] font-extrabold text-[var(--ink)]">
            Available cafes &amp; kitchens,{' '}
            <span className="text-[var(--ink-faint)]">ready for your order.</span>
          </h2>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-[28px] bg-[var(--surface)] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[28px] bg-[var(--surface)] p-8 text-center text-[15px] text-[var(--tag-red-fg)]">
            Could not load cafes right now. Please try again.
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[28px] bg-[var(--surface)] p-12 text-center space-y-3">
            <p className="text-[18px] font-bold text-[var(--ink)]">No matching cafes</p>
            <p className="text-[14px] text-[var(--ink-soft)]">Try a different search term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((r) => {
              const canManage = role === 'ADMIN' || (role === 'RESTAURANT_OWNER' && ownedCafeIds.has(r.id));
              const isPremium = r.subscriptionPlan === 'PREMIUM';
              return (
                <article
                  key={r.id}
                  className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting transition-all ease-cafe hover:-translate-y-1 hover:shadow-floating flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[12px] font-semibold px-3 py-1 rounded-full ${
                          isPremium
                            ? 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]'
                            : 'bg-[var(--surface-muted)] text-[var(--ink-soft)]'
                        }`}
                      >
                        {isPremium ? 'Dine-In & Delivery' : 'Dine-In Only'}
                      </span>
                      <span className="text-[12px] font-semibold px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--ink)] tabular-nums">
                        {r.pointsPerHundredRupees} pts / ₹100
                      </span>
                    </div>

                    <h3 className="text-[22px] leading-[28px] font-bold text-[var(--ink)]">{r.name}</h3>
                    <p className="text-[14px] leading-[22px] text-[var(--ink-soft)] line-clamp-2 max-w-[60ch]">
                      {r.description}
                    </p>
                    <p className="text-[13px] text-[var(--ink-faint)] flex items-center gap-1.5">
                      <MapPin size={14} className="flex-shrink-0" />
                      <span className="truncate">{r.address}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
                    <button
                      type="button"
                      onClick={() => navigate(`/menu/${r.id}`)}
                      className="flex-1 h-11 px-4 rounded-full bg-[var(--cta)] text-[var(--surface)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                    >
                      <UtensilsCrossed size={14} /> View Menu
                    </button>
                    {(role === 'CUSTOMER' || role === 'ADMIN' || !isLoggedIn) && (
                      <button
                        type="button"
                        onClick={() => navigate(isLoggedIn ? `/loyalty/${r.id}` : '/login')}
                        className="h-11 px-4 rounded-full bg-[var(--accent-soft)] text-[var(--ink)] text-[13px] font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--accent)]"
                      >
                        <Award size={14} /> Points
                      </button>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate(`/owner/${r.id}`)}
                          className="h-11 px-3.5 rounded-full bg-[var(--surface-muted)] text-[var(--ink)] text-[13px] font-semibold inline-flex items-center gap-1.5"
                        >
                          <Store size={14} /> Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/kitchen/${r.id}`)}
                          className="h-11 px-3.5 rounded-full border border-[var(--line)] text-[var(--ink)] text-[13px] font-semibold inline-flex items-center gap-1.5"
                        >
                          <ChefHat size={14} /> Kitchen
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* How Ordering Works */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-16 sm:pt-24 space-y-6">
        <h2 className="text-[28px] leading-[34px] md:text-[40px] md:leading-[46px] font-extrabold text-[var(--ink)]">
          How ordering works, <span className="text-[var(--ink-faint)]">in three steps.</span>
        </h2>
        <div className="space-y-3 max-w-3xl">
          <StepAccordion
            number="01"
            title="Pick a cafe & browse real-time menus"
            body="Choose any registered cafe or scan its table QR. View dish photography, prices, and redeemable reward point costs."
            defaultOpen
          />
          <StepAccordion
            number="02"
            title="Order Dine-In or Home Delivery"
            body="All cafes support fast Dine-In ordering. Cafes with a Premium subscription also unlock Home Delivery right from the cart."
          />
          <StepAccordion
            number="03"
            title="Pay with UPI & collect cafe-scoped points"
            body="Complete payment via UPI, download your PDF bill, and earn points redeemable exclusively at that cafe."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-16 sm:pt-24">
        <div className="bg-[var(--cta)] text-[var(--surface)] rounded-[36px] p-8 sm:p-12 flex flex-col md:flex-row justify-between gap-8">
          <div className="space-y-2">
            <p className="font-display text-[24px] font-extrabold">CafePoint</p>
            <p className="text-[14px] text-[var(--ink-faint)] max-w-[40ch]">
              QR ordering, kitchen queues, UPI billing, and cafe-scoped loyalty rewards.
            </p>
          </div>
          <div className="flex flex-wrap gap-8 text-[14px]">
            <div className="space-y-2">
              <p className="font-semibold text-[var(--surface)]">Explore</p>
              <button type="button" onClick={() => navigate('/restaurants')} className="block text-[var(--ink-faint)] hover:text-[var(--surface)]">Cafes</button>
              <button type="button" onClick={() => navigate('/orders')} className="block text-[var(--ink-faint)] hover:text-[var(--surface)]">Orders</button>
              <button type="button" onClick={() => navigate('/login')} className="block text-[var(--ink-faint)] hover:text-[var(--surface)]">Sign In</button>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-[var(--surface)]">Hours</p>
              <p className="text-[var(--ink-faint)]">Daily · 8:00 AM – 11:00 PM</p>
            </div>
          </div>
        </div>
      </footer>
    </AppShell>
  );
}

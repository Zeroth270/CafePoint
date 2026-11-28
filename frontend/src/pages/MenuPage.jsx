import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMenu, getRestaurant, getRestaurantReviews } from '../services/api';
import { useCartStore, useAuthStore } from '../store';
import AppShell from '../components/ui/AppShell';
import FoodCard from '../components/ui/FoodCard';
import { CategoryChip, FloatingCartBar, QuantityStepper, RatingPill, SegmentedTabs } from '../components/ui/Controls';
import { IconButton, PrimaryButton } from '../components/ui/Buttons';
import { ArrowLeft, Heart, Search, X, Clock, Flame, Star } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MenuPage() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn, role } = useAuthStore();
  const { items: cartItems, addItem, updateQuantity, total } = useCartStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [redeemableOnly, setRedeemableOnly] = useState(false);
  const [likedIds, setLikedIds] = useState(new Set());
  const [detailItem, setDetailItem] = useState(null);
  const [detailTab, setDetailTab] = useState('description');

  const { data: restaurant } = useQuery({
    queryKey: ['restaurant', restaurantId],
    queryFn: () => getRestaurant(restaurantId).then((r) => r.data),
  });

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['menu', restaurantId],
    queryFn: () => getMenu(restaurantId).then((r) => r.data),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', restaurantId],
    queryFn: () => getRestaurantReviews(restaurantId).then((r) => r.data),
  });

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const getQuantity = (itemId) => cartItems.find((i) => i.id === itemId)?.quantity || 0;

  const handleAdd = (item) => {
    if (!isLoggedIn) {
      toast('Please sign in to place an order');
      navigate('/login');
      return;
    }
    if (role === 'RESTAURANT_OWNER') {
      toast.error('Cafe owners cannot place customer orders. Sign in as a Customer.');
      return;
    }
    addItem(Number(restaurantId), item);
    toast.success(`${item.name} added`);
  };

  const handleDecrement = (item) => {
    updateQuantity(item.id, getQuantity(item.id) - 1);
  };

  const toggleLike = (id) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const categories = ['All', ...Array.from(new Set(data.map((i) => i.category || 'Other')))];

  const filtered = data.filter((item) => {
    if (selectedCategory !== 'All' && (item.category || 'Other') !== selectedCategory) return false;
    if (redeemableOnly && !item.redeemable) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q) ||
      (item.ingredients || '').toLowerCase().includes(q)
    );
  });

  const grouped = filtered.reduce((acc, item) => {
    const cat = item.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <AppShell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] leading-[34px] md:text-[40px] md:leading-[46px] font-extrabold text-[var(--ink)]">
                {restaurant?.name || 'Menu'}
              </h1>
              {avgRating && <RatingPill value={avgRating} count={reviews.length} />}
            </div>
            {restaurant && (
              <p className="text-[14px] text-[var(--ink-soft)]">
                {restaurant.subscriptionPlan === 'PREMIUM' ? 'Dine-In & Home Delivery' : 'Dine-In Only'} ·{' '}
                <span className="tabular-nums">{restaurant.pointsPerHundredRupees} pts / ₹100</span>
              </p>
            )}
          </div>
        </div>

        {/* Sticky Filter Bar */}
        <div className="sticky top-[76px] z-20 bg-[var(--bg-page)] py-3 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes or ingredients..."
                aria-label="Search menu"
                className="w-full h-12 pl-11 pr-4 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
              />
            </div>
            <button
              type="button"
              onClick={() => setRedeemableOnly((v) => !v)}
              className={`h-12 px-5 rounded-full text-[13px] font-semibold border transition-colors ease-cafe inline-flex items-center gap-2 ${
                redeemableOnly
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--ink)]'
                  : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]'
              }`}
            >
              <Star size={14} /> Points Redeemable
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
            {categories.map((cat) => (
              <CategoryChip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </CategoryChip>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-72 rounded-[28px] bg-[var(--surface)] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[28px] bg-[var(--surface)] p-8 text-center text-[var(--tag-red-fg)]">
            Failed to load menu.
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[28px] bg-[var(--surface)] p-12 text-center space-y-2">
            <p className="text-[18px] font-bold text-[var(--ink)]">No dishes found</p>
            <p className="text-[14px] text-[var(--ink-soft)]">Clear your search or category filter.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {Object.entries(grouped).map(([category, items]) => (
              <section key={category} className="space-y-4">
                <h2 className="text-[22px] leading-[28px] font-bold text-[var(--ink)]">{category}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((item) => (
                    <FoodCard
                      key={item.id}
                      item={item}
                      quantity={getQuantity(item.id)}
                      liked={likedIds.has(item.id)}
                      onToggleLike={toggleLike}
                      onAdd={handleAdd}
                      onDecrement={handleDecrement}
                      onOpenDetail={(it) => { setDetailItem(it); setDetailTab('description'); }}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Customer Reviews */}
        <section className="pt-8 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[22px] leading-[28px] font-bold text-[var(--ink)]">
              Customer Reviews, <span className="text-[var(--ink-faint)]">from verified orders.</span>
            </h2>
            {avgRating && <RatingPill value={avgRating} count={reviews.length} />}
          </div>

          {reviews.length === 0 ? (
            <div className="bg-[var(--surface)] rounded-[28px] p-6 text-[14px] text-[var(--ink-soft)] shadow-resting">
              No reviews yet. Be the first to leave feedback after your order!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <article key={rev.id} className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--ink)] font-bold text-[14px] flex items-center justify-center">
                        {rev.customerName.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-[14px] font-bold text-[var(--ink)]">{rev.customerName}</p>
                        <p className="text-[12px] text-[var(--ink-faint)]">
                          {new Date(rev.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <RatingPill value={String(rev.rating)} />
                  </div>
                  <p className="text-[14px] leading-[22px] text-[var(--ink-soft)] max-w-[60ch]">
                    {rev.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Item Detail Sheet */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center p-0 md:p-6"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="bg-[var(--surface)] w-full max-w-lg rounded-t-[28px] md:rounded-[28px] overflow-hidden shadow-floating"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] bg-[var(--surface-muted)]">
              {detailItem.imageUrl && (
                <img src={detailItem.imageUrl} alt={detailItem.name} className="w-full h-full object-cover" />
              )}
              <div className="absolute top-4 left-4 right-4 flex justify-between">
                <IconButton label="Close detail" onClick={() => setDetailItem(null)}>
                  <X size={19} strokeWidth={1.75} />
                </IconButton>
                <IconButton label="Favorite item" onClick={() => toggleLike(detailItem.id)}>
                  <Heart
                    size={19}
                    strokeWidth={1.75}
                    className={likedIds.has(detailItem.id) ? 'fill-[var(--tag-red-fg)] text-[var(--tag-red-fg)]' : ''}
                  />
                </IconButton>
              </div>
            </div>

            <div className="-mt-6 relative bg-[var(--surface)] rounded-t-[28px] p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[24px] leading-[30px] font-extrabold text-[var(--ink)]">{detailItem.name}</h3>
                <span className="text-[22px] font-bold text-[var(--ink)] tabular-nums">₹{detailItem.price}</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[20px] bg-[var(--accent-soft)] p-3 text-center">
                  <Clock size={16} className="mx-auto text-[var(--ink)] mb-1" />
                  <p className="text-[14px] font-bold text-[var(--ink)] tabular-nums">15 min</p>
                  <p className="text-[11px] text-[var(--ink-soft)]">Prep time</p>
                </div>
                <div className="rounded-[20px] bg-[var(--tag-green-bg)] p-3 text-center">
                  <Flame size={16} className="mx-auto text-[var(--tag-green-fg)] mb-1" />
                  <p className="text-[14px] font-bold text-[var(--ink)]">Fresh</p>
                  <p className="text-[11px] text-[var(--ink-soft)]">Made to order</p>
                </div>
                <div className="rounded-[20px] bg-[var(--tag-orange-bg)] p-3 text-center">
                  <Star size={16} className="mx-auto text-[var(--tag-orange-fg)] mb-1" />
                  <p className="text-[14px] font-bold text-[var(--ink)] tabular-nums">
                    {detailItem.redeemable ? `${detailItem.pointsCost} pts` : 'Earn pts'}
                  </p>
                  <p className="text-[11px] text-[var(--ink-soft)]">Rewards</p>
                </div>
              </div>

              <SegmentedTabs
                options={[
                  { value: 'description', label: 'Description' },
                  { value: 'ingredients', label: 'Ingredients' },
                ]}
                value={detailTab}
                onChange={setDetailTab}
              />

              <p className="text-[14px] leading-[22px] text-[var(--ink-soft)] max-w-[60ch]">
                {detailTab === 'description'
                  ? detailItem.description || 'Prepared fresh to order in our kitchen.'
                  : detailItem.ingredients || 'Fresh seasonal ingredients.'}
              </p>

              <div className="flex items-center justify-between gap-4 pt-2">
                <QuantityStepper
                  value={getQuantity(detailItem.id) || 1}
                  onDecrement={() => getQuantity(detailItem.id) > 0 && handleDecrement(detailItem)}
                  onIncrement={() => handleAdd(detailItem)}
                />
                <PrimaryButton
                  className="flex-1"
                  onClick={() => {
                    if (getQuantity(detailItem.id) === 0) handleAdd(detailItem);
                    setDetailItem(null);
                  }}
                >
                  Add to cart · ₹{detailItem.price}
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}

      <FloatingCartBar items={cartItems} total={total} onClick={() => navigate('/cart')} />
    </AppShell>
  );
}

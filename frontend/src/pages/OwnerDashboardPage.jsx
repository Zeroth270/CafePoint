import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRestaurant, getMenu, addMenuItem, deleteMenuItem, updateLoyaltyConfig } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { AccentButton, IconButton, PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { ArrowLeft, Trash2, ChefHat, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';

export default function OwnerDashboardPage() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [itemForm, setItemForm] = useState({
    name: '', description: '', ingredients: '', category: 'Snacks', imageUrl: '',
    price: '', redeemable: false, pointsCost: 0, availableForDelivery: false,
  });

  const { data: restaurant, isLoading: loadingRest } = useQuery({
    queryKey: ['restaurant', restaurantId],
    queryFn: () => getRestaurant(restaurantId).then((r) => r.data),
  });

  const { data: menu = [] } = useQuery({
    queryKey: ['menu', restaurantId],
    queryFn: () => getMenu(restaurantId).then((r) => r.data),
  });

  const [loyaltyForm, setLoyaltyForm] = useState(null);

  const addMutation = useMutation({
    mutationFn: (payload) => addMenuItem(restaurantId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu', restaurantId] });
      toast.success('Menu item added');
      setItemForm({ name: '', description: '', ingredients: '', category: 'Snacks', imageUrl: '', price: '', redeemable: false, pointsCost: 0, availableForDelivery: false });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Access denied or invalid item'),
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId) => deleteMenuItem(itemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu', restaurantId] });
      toast.success('Item deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Access denied'),
  });

  const loyaltyMutation = useMutation({
    mutationFn: (payload) => updateLoyaltyConfig(restaurantId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant', restaurantId] });
      toast.success('Loyalty config updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Access denied'),
  });

  if (loadingRest) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto px-4 py-20 text-center text-[14px] text-[var(--ink-soft)]">Loading…</div>
      </AppShell>
    );
  }
  if (!restaurant) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto px-4 py-20 text-center text-[15px] text-[var(--tag-red-fg)]">Cafe not found.</div>
      </AppShell>
    );
  }

  const currentLoyalty = loyaltyForm || {
    pointsPerHundredRupees: restaurant.pointsPerHundredRupees,
    redemptionThreshold: restaurant.redemptionThreshold,
    pointValueInRupees: restaurant.pointValueInRupees,
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    addMutation.mutate({
      ...itemForm,
      price: Number(itemForm.price),
      pointsCost: Number(itemForm.pointsCost) || 0,
      available: true,
    });
  };

  return (
    <AppShell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
              <ArrowLeft size={20} strokeWidth={1.75} />
            </IconButton>
            <div>
              <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">{restaurant.name}</h1>
              <p className="text-[14px] text-[var(--ink-soft)]">Plan: {restaurant.subscriptionPlan}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={() => navigate('/verify-bill')}>
              <QrCode size={17} /> Verify Bill QR
            </SecondaryButton>
            <SecondaryButton onClick={() => navigate(`/kitchen/${restaurant.id}`)}>
              <ChefHat size={17} /> Open Kitchen
            </SecondaryButton>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            {/* Loyalty Config */}
            <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
              <h2 className="text-[20px] font-bold text-[var(--ink)]">Loyalty Rules</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-soft)] mb-1">Points / ₹100</label>
                  <input
                    type="number"
                    min={1}
                    value={currentLoyalty.pointsPerHundredRupees}
                    onChange={(e) => setLoyaltyForm({ ...currentLoyalty, pointsPerHundredRupees: Number(e.target.value) })}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-soft)] mb-1">Redemption Threshold</label>
                  <input
                    type="number"
                    min={1}
                    value={currentLoyalty.redemptionThreshold}
                    onChange={(e) => setLoyaltyForm({ ...currentLoyalty, redemptionThreshold: Number(e.target.value) })}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-soft)] mb-1">1 Point Value (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    value={currentLoyalty.pointValueInRupees}
                    onChange={(e) => setLoyaltyForm({ ...currentLoyalty, pointValueInRupees: Number(e.target.value) })}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] tabular-nums"
                  />
                </div>
              </div>
              <AccentButton onClick={() => loyaltyMutation.mutate(currentLoyalty)} disabled={loyaltyMutation.isPending} className="w-full">
                Save Loyalty Rules
              </AccentButton>
            </section>

            {/* Add Menu Item */}
            <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
              <h2 className="text-[20px] font-bold text-[var(--ink)]">Add Menu Item</h2>
              <form onSubmit={handleAddItem} className="space-y-3">
                <input required placeholder="Item name" value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                <div className="grid grid-cols-2 gap-3">
                  <input required type="number" step="0.01" placeholder="Price (₹)" value={itemForm.price}
                    onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px] tabular-nums" />
                  <input placeholder="Category" value={itemForm.category}
                    onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                </div>
                <input placeholder="Ingredients" value={itemForm.ingredients}
                  onChange={(e) => setItemForm({ ...itemForm, ingredients: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                <input placeholder="Image URL (/images/menu/...)" value={itemForm.imageUrl}
                  onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                <input placeholder="Description" value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                <PrimaryButton withArrow type="submit" disabled={addMutation.isPending} className="w-full justify-between">
                  {addMutation.isPending ? 'Adding…' : 'Add to Menu'}
                </PrimaryButton>
              </form>
            </section>
          </div>

          {/* Current Menu */}
          <section className="lg:col-span-7 bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
            <h2 className="text-[20px] font-bold text-[var(--ink)] tabular-nums">Current Menu ({menu.length})</h2>
            <div className="divide-y divide-[var(--line)]">
              {menu.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="w-14 h-14 object-cover rounded-[20px] flex-shrink-0 bg-[var(--surface-muted)]"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-[15px] text-[var(--ink)] truncate">
                        {item.name} <span className="text-[var(--ink-faint)] font-normal text-[13px]">· {item.category}</span>
                      </p>
                      <p className="text-[14px] font-semibold text-[var(--ink-soft)] tabular-nums">₹{item.price}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => deleteMutation.mutate(item.id)}
                    className="w-10 h-10 rounded-full hover:bg-[var(--tag-red-bg)] text-[var(--ink-faint)] hover:text-[var(--tag-red-fg)] inline-flex items-center justify-center"
                  >
                    <Trash2 size={16} strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../store';
import { getLoyaltyPoints, getRestaurant, placeOrder } from '../services/api';
import { useQuery } from '@tanstack/react-query';
import AppShell from '../components/ui/AppShell';
import { IconButton, PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { QuantityStepper, SegmentedTabs } from '../components/ui/Controls';
import { ArrowLeft, Trash2, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CartPage() {
  const { items, restaurantId, updateQuantity, removeItem, clearCart, total } = useCartStore();
  const navigate = useNavigate();
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [orderType, setOrderType] = useState('DINE_IN');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [loading, setLoading] = useState(false);

  const { data: restaurant } = useQuery({
    queryKey: ['restaurant', restaurantId],
    queryFn: () => (restaurantId ? getRestaurant(restaurantId).then((r) => r.data) : null),
    enabled: !!restaurantId,
  });

  const canDeliver = restaurant?.subscriptionPlan === 'PREMIUM';

  const { data: loyalty } = useQuery({
    queryKey: ['loyalty', restaurantId],
    queryFn: () => (restaurantId ? getLoyaltyPoints(restaurantId).then((r) => r.data) : null),
    enabled: !!restaurantId,
  });

  const discount = loyalty ? Math.min(redeemPoints * 0.5, total) : 0;
  const finalAmount = total - discount;

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;
    if (orderType === 'ONLINE_DELIVERY' && !deliveryAddress.trim()) {
      toast.error('Please enter a delivery address');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        restaurantId,
        orderType,
        items: items.map((i) => ({ menuItemId: i.id, quantity: i.quantity })),
        pointsToRedeem: redeemPoints,
        deliveryAddress: orderType === 'ONLINE_DELIVERY' ? deliveryAddress : null,
        specialInstructions,
      };
      const { data } = await placeOrder(payload);
      clearCart();
      toast.success('Order placed');
      navigate(`/orders/${data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <AppShell>
        <div className="max-w-[1200px] mx-auto px-4 py-20 flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-full bg-[var(--accent-soft)] text-[var(--ink)] flex items-center justify-center">
            <ShoppingBag size={30} strokeWidth={1.75} />
          </div>
          <h1 className="text-[28px] font-extrabold text-[var(--ink)]">
            Your cart is empty, <span className="text-[var(--ink-faint)]">for now.</span>
          </h1>
          <SecondaryButton onClick={() => navigate('/restaurants')}>Browse Cafes</SecondaryButton>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
              Cart &amp; Checkout
            </h1>
            {restaurant && <p className="text-[14px] text-[var(--ink-soft)]">{restaurant.name}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Items Card */}
          <div className="lg:col-span-7 bg-[var(--surface)] rounded-[28px] p-6 shadow-resting divide-y divide-[var(--line)]">
            {items.map((item) => (
              <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-16 h-16 rounded-[20px] object-cover flex-shrink-0 bg-[var(--surface-muted)]"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[16px] text-[var(--ink)] truncate">{item.name}</p>
                  <p className="text-[14px] text-[var(--ink-soft)] tabular-nums">₹{item.price}</p>
                </div>
                <QuantityStepper
                  value={item.quantity}
                  onDecrement={() => updateQuantity(item.id, item.quantity - 1)}
                  onIncrement={() => updateQuantity(item.id, item.quantity + 1)}
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeItem(item.id)}
                  className="text-[var(--ink-faint)] hover:text-[var(--tag-red-fg)] p-2"
                >
                  <Trash2 size={17} strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>

          {/* Checkout Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-5">
              <div className="space-y-2">
                <label className="block text-[13px] font-semibold text-[var(--ink)]">Order Type</label>
                <SegmentedTabs
                  options={[
                    { value: 'DINE_IN', label: 'Dine In' },
                    { value: 'ONLINE_DELIVERY', label: canDeliver ? 'Delivery' : 'Delivery (Premium)' },
                  ]}
                  value={orderType}
                  onChange={(val) => {
                    if (val === 'ONLINE_DELIVERY' && !canDeliver) {
                      toast.error('Home delivery requires a Premium subscription cafe.');
                      return;
                    }
                    setOrderType(val);
                  }}
                />
                {!canDeliver && restaurant && (
                  <p className="text-[12px] text-[var(--tag-orange-fg)]">
                    Home delivery is available for Premium cafes only. Dine-In is enabled.
                  </p>
                )}
              </div>

              {orderType === 'ONLINE_DELIVERY' && canDeliver && (
                <div>
                  <label className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                    Delivery Address
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Flat, street, landmark"
                    rows={2}
                    className="w-full bg-[var(--surface-muted)] rounded-[16px] px-4 py-3 text-[14px] text-[var(--ink)] resize-none"
                  />
                </div>
              )}

              {loyalty && loyalty.currentBalance > 0 && (
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-[13px] font-semibold text-[var(--ink)]">Redeem Points</label>
                    <span className="text-[12px] font-semibold text-[var(--tag-green-fg)] tabular-nums">
                      Balance: {loyalty.currentBalance} pts
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={loyalty.currentBalance}
                    value={redeemPoints}
                    onChange={(e) => setRedeemPoints(Math.min(Number(e.target.value), loyalty.currentBalance))}
                    className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)] tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                  Kitchen Note
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Less spice, extra crispy..."
                  rows={2}
                  className="w-full bg-[var(--surface-muted)] rounded-[16px] px-4 py-3 text-[14px] text-[var(--ink)] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[var(--line)] space-y-2 text-[14px]">
                <div className="flex justify-between text-[var(--ink-soft)] tabular-nums">
                  <span>Sub-total</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[var(--tag-green-fg)] tabular-nums">
                    <span>Points discount</span>
                    <span>-₹{discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[20px] font-bold text-[var(--ink)] pt-2 border-t border-[var(--line)] tabular-nums">
                  <span>Total</span>
                  <span>₹{finalAmount.toFixed(2)}</span>
                </div>
              </div>

              <PrimaryButton
                withArrow
                onClick={handlePlaceOrder}
                disabled={loading}
                className="w-full justify-between"
              >
                {loading ? 'Placing order…' : `Place Order · ₹${finalAmount.toFixed(2)}`}
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

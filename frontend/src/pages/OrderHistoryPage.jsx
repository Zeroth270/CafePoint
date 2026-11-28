import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMyOrders } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton, SecondaryButton } from '../components/ui/Buttons';
import { ArrowLeft, ChevronRight, Package } from 'lucide-react';

const STATUS_STYLE = {
  PENDING: 'bg-[var(--accent-soft)] text-[var(--ink)]',
  CONFIRMED: 'bg-[var(--surface-muted)] text-[var(--ink)]',
  PREPARING: 'bg-[var(--tag-orange-bg)] text-[var(--tag-orange-fg)]',
  READY: 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]',
  SERVED: 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]',
  COMPLETED: 'bg-[var(--surface-muted)] text-[var(--ink-soft)]',
  CANCELLED: 'bg-[var(--tag-red-bg)] text-[var(--tag-red-fg)]',
};

export default function OrderHistoryPage() {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => getMyOrders().then((r) => r.data),
  });

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
            Orders, <span className="text-[var(--ink-faint)]">all in one place.</span>
          </h1>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-[20px] bg-[var(--surface)] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-[var(--surface)] rounded-[28px] p-12 text-center space-y-4 shadow-resting">
            <div className="w-16 h-16 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--ink)] flex items-center justify-center">
              <Package size={28} strokeWidth={1.75} />
            </div>
            <p className="text-[18px] font-bold text-[var(--ink)]">No orders yet</p>
            <SecondaryButton onClick={() => navigate('/restaurants')}>Browse Cafes</SecondaryButton>
          </div>
        ) : (
          <div className="bg-[var(--surface)] rounded-[28px] shadow-resting divide-y divide-[var(--line)] overflow-hidden">
            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => navigate(`/orders/${order.id}`)}
                className="w-full p-5 flex items-center gap-4 text-left hover:bg-[var(--surface-muted)] transition-colors ease-cafe"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[16px] text-[var(--ink)]">{order.restaurantName}</p>
                  <p className="text-[13px] text-[var(--ink-soft)] tabular-nums mt-0.5">
                    {order.items.length} item{order.items.length > 1 ? 's' : ''} · ₹{order.amountPaid} ·{' '}
                    {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <span className={`text-[12px] font-semibold px-3 py-1 rounded-full ${STATUS_STYLE[order.status] || 'bg-[var(--surface-muted)] text-[var(--ink-soft)]'}`}>
                  {order.status}
                </span>
                <ChevronRight size={18} className="text-[var(--ink-faint)]" />
              </button>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

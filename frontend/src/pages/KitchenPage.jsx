import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getKitchenOrders, updateOrderStatus } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton, PrimaryButton } from '../components/ui/Buttons';
import toast from 'react-hot-toast';
import { ArrowLeft, RefreshCw, ChefHat } from 'lucide-react';

const NEXT_STATUS = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED',
  SERVED: 'COMPLETED',
};

const STATUS_TAG = {
  PENDING: 'bg-[var(--accent-soft)] text-[var(--ink)]',
  CONFIRMED: 'bg-[var(--surface-muted)] text-[var(--ink)]',
  PREPARING: 'bg-[var(--tag-orange-bg)] text-[var(--tag-orange-fg)]',
  READY: 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]',
  SERVED: 'bg-[var(--tag-green-bg)] text-[var(--tag-green-fg)]',
};

export default function KitchenPage() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: orders = [], isLoading, refetch } = useQuery({
    queryKey: ['kitchen', restaurantId],
    queryFn: () => getKitchenOrders(restaurantId).then((r) => r.data),
    refetchInterval: 10000,
  });

  const mutation = useMutation({
    mutationFn: ({ orderId, status }) => updateOrderStatus(orderId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kitchen', restaurantId] });
      toast.success('Status updated');
    },
    onError: () => toast.error('Failed to update status'),
  });

  return (
    <AppShell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
              <ArrowLeft size={20} strokeWidth={1.75} />
            </IconButton>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
              Kitchen Queue, <span className="text-[var(--ink-faint)]">live orders.</span>
            </h1>
          </div>
          <IconButton label="Refresh orders" onClick={() => refetch()}>
            <RefreshCw size={18} strokeWidth={1.75} />
          </IconButton>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-[28px] bg-[var(--surface)] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-[var(--surface)] rounded-[28px] p-12 text-center space-y-3 shadow-resting">
            <div className="w-16 h-16 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--ink)] flex items-center justify-center">
              <ChefHat size={28} strokeWidth={1.75} />
            </div>
            <p className="text-[18px] font-bold text-[var(--ink)]">No active orders</p>
            <p className="text-[14px] text-[var(--ink-soft)]">New dine-in and delivery tickets will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orders.map((order) => (
              <article
                key={order.id}
                className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="text-[20px] font-bold text-[var(--ink)] tabular-nums">Order #{order.id}</p>
                      <p className="text-[13px] text-[var(--ink-soft)] tabular-nums mt-0.5">
                        {order.tableNumber ? `Table ${order.tableNumber}` : order.orderType.replace('_', ' ')} ·{' '}
                        {new Date(order.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className={`text-[12px] font-semibold px-3 py-1 rounded-full ${STATUS_TAG[order.status] || 'bg-[var(--surface-muted)] text-[var(--ink)]'}`}>
                      {order.status}
                    </span>
                  </div>

                  <ul className="space-y-2 border-t border-[var(--line)] pt-4">
                    {order.items.map((item, i) => (
                      <li key={i} className="text-[15px] text-[var(--ink)] flex gap-2.5 tabular-nums">
                        <span className="font-bold text-[var(--tag-orange-fg)]">{item.quantity}×</span>
                        <span>{item.itemName}</span>
                      </li>
                    ))}
                  </ul>

                  {order.specialInstructions && (
                    <p className="text-[13px] text-[var(--ink)] bg-[var(--accent-soft)] rounded-[16px] px-3.5 py-2.5">
                      Note: {order.specialInstructions}
                    </p>
                  )}
                </div>

                {NEXT_STATUS[order.status] && (
                  <PrimaryButton
                    withArrow
                    onClick={() => mutation.mutate({ orderId: order.id, status: NEXT_STATUS[order.status] })}
                    disabled={mutation.isPending}
                    className="w-full justify-between"
                  >
                    Mark as {NEXT_STATUS[order.status]}
                  </PrimaryButton>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

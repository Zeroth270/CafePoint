import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getLoyaltyPoints, getLoyaltyTransactions } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton } from '../components/ui/Buttons';
import { ArrowLeft, Star, TrendingUp, Gift } from 'lucide-react';

export default function LoyaltyPage() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();

  const { data: points } = useQuery({
    queryKey: ['loyalty', restaurantId],
    queryFn: () => getLoyaltyPoints(restaurantId).then((r) => r.data),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['loyalty-tx', restaurantId],
    queryFn: () => getLoyaltyTransactions(restaurantId).then((r) => r.data),
  });

  if (!points) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center text-[14px] text-[var(--ink-soft)]">Loading points…</div>
      </AppShell>
    );
  }

  const progress = Math.min((points.currentBalance / points.redemptionThreshold) * 100, 100);
  const remaining = Math.max(0, points.redemptionThreshold - points.currentBalance);

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">Reward Points</h1>
            <p className="text-[14px] text-[var(--ink-soft)]">{points.restaurantName} · Cafe-scoped</p>
          </div>
        </div>

        {/* Amber Balance Panel (black text on amber per WCAG AA) */}
        <section className="bg-[var(--accent)] rounded-[36px] p-8 text-[var(--ink)] space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] text-[12px] font-semibold">
            <Star size={14} className="fill-[var(--accent)] text-[var(--accent)]" /> Available Balance
          </div>

          <p className="text-[56px] leading-[60px] font-extrabold tabular-nums">
            {points.currentBalance} <span className="text-[20px] font-bold">pts</span>
          </p>

          <div className="space-y-2">
            <div className="bg-[var(--surface)]/50 rounded-full h-2.5 overflow-hidden">
              <div className="bg-[var(--cta)] rounded-full h-2.5 transition-all ease-cafe" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-[14px] font-medium tabular-nums">
              {remaining > 0 ? `${remaining} more pts to unlock redemption` : 'Ready to redeem at checkout'}
            </p>
          </div>
        </section>

        {/* Stat Tiles */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[20px] bg-[var(--tag-green-bg)] p-5 space-y-1">
            <TrendingUp size={20} className="text-[var(--tag-green-fg)]" />
            <p className="text-[24px] font-bold text-[var(--ink)] tabular-nums">{points.totalEarned}</p>
            <p className="text-[12px] text-[var(--ink-soft)]">Total Earned</p>
          </div>
          <div className="rounded-[20px] bg-[var(--accent-soft)] p-5 space-y-1">
            <Gift size={20} className="text-[var(--ink)]" />
            <p className="text-[24px] font-bold text-[var(--ink)] tabular-nums">{points.totalRedeemed}</p>
            <p className="text-[12px] text-[var(--ink-soft)]">Total Redeemed</p>
          </div>
        </div>

        {/* Transaction History */}
        <section className="bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
          <h2 className="text-[18px] font-bold text-[var(--ink)]">Transaction History</h2>
          {transactions.length === 0 ? (
            <p className="text-[14px] text-[var(--ink-soft)] text-center py-6">No transactions yet.</p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {transactions.map((tx) => (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-medium text-[var(--ink)]">{tx.description}</p>
                    <p className="text-[12px] text-[var(--ink-faint)]">
                      {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <span
                    className={`text-[15px] font-bold tabular-nums ${
                      tx.type === 'EARN' ? 'text-[var(--tag-green-fg)]' : 'text-[var(--tag-red-fg)]'
                    }`}
                  >
                    {tx.type === 'EARN' ? '+' : '-'}{tx.points}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

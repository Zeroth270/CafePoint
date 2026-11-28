import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMyCafes, createRestaurant } from '../services/api';
import AppShell from '../components/ui/AppShell';
import { IconButton, PrimaryButton } from '../components/ui/Buttons';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    name: '', description: '', address: '', phone: '', email: '',
    subscriptionPlan: 'STANDARD', ownerPhone: '', ownerName: '',
    pointsPerHundredRupees: 10, redemptionThreshold: 250, pointValueInRupees: 0.5,
  });

  const { data: restaurants = [] } = useQuery({
    queryKey: ['admin-restaurants'],
    queryFn: () => getMyCafes().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createRestaurant(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] });
      qc.invalidateQueries({ queryKey: ['admin-restaurants'] });
      toast.success('Cafe registered');
      setForm({ name: '', description: '', address: '', phone: '', email: '', subscriptionPlan: 'STANDARD', ownerPhone: '', ownerName: '', pointsPerHundredRupees: 10, redemptionThreshold: 250, pointValueInRupees: 0.5 });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Admin access required'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({
      ...form,
      pointsPerHundredRupees: Number(form.pointsPerHundredRupees),
      redemptionThreshold: Number(form.redemptionThreshold),
      pointValueInRupees: Number(form.pointValueInRupees),
    });
  };

  return (
    <AppShell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="flex items-center gap-4">
          <IconButton label="Back to cafes" onClick={() => navigate('/restaurants')}>
            <ArrowLeft size={20} strokeWidth={1.75} />
          </IconButton>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
              Admin Portal, <span className="text-[var(--ink-faint)]">all registered cafes.</span>
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
            <h2 className="text-[20px] font-bold text-[var(--ink)]">Register New Cafe</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Cafe Name" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
                <select value={form.subscriptionPlan}
                  onChange={(e) => setForm({ ...form, subscriptionPlan: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]">
                  <option value="BASIC">BASIC (Small Vendor)</option>
                  <option value="STANDARD">STANDARD (Dine-in)</option>
                  <option value="PREMIUM">PREMIUM (With Delivery)</option>
                </select>
                <input required placeholder="Owner Phone (10 digits)" value={form.ownerPhone}
                  onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px] tabular-nums" />
                <input placeholder="Owner Name" value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
              </div>
              <input placeholder="Address" value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
              <input placeholder="Description" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[14px]" />
              <PrimaryButton withArrow type="submit" disabled={createMutation.isPending} className="w-full justify-between">
                {createMutation.isPending ? 'Creating…' : 'Create Cafe'}
              </PrimaryButton>
            </form>
          </section>

          <section className="lg:col-span-6 bg-[var(--surface)] rounded-[28px] p-6 shadow-resting space-y-4">
            <h2 className="text-[20px] font-bold text-[var(--ink)] tabular-nums">
              Registered Cafes ({restaurants.length})
            </h2>
            <div className="divide-y divide-[var(--line)]">
              {restaurants.map((r) => (
                <div key={r.id} className="py-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[15px] text-[var(--ink)]">{r.name}</p>
                    <p className="text-[13px] text-[var(--ink-soft)] tabular-nums">
                      {r.subscriptionPlan} · {r.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/owner/${r.id}`)}
                    className="h-10 px-4 rounded-full bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--ink)] text-[13px] font-semibold transition-colors ease-cafe"
                  >
                    Manage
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

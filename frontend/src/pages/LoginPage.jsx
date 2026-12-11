import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { loginUser, registerUser, getMyCafes } from '../services/api';
import { useAuthStore } from '../store';
import { PrimaryButton } from '../components/ui/Buttons';
import { SegmentedTabs } from '../components/ui/Controls';
import { Coffee } from 'lucide-react';

const ROLES = [
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'RESTAURANT_OWNER', label: 'Cafe Owner' },
  { value: 'ADMIN', label: 'Admin' },
];

const DEMO_CREDENTIALS = [
  { label: 'Customer', email: 'sahil@cafeidea.in', password: 'customer123', role: 'CUSTOMER' },
  { label: 'Owner', email: 'priya@cafeidea.in', password: 'owner123', role: 'RESTAURANT_OWNER' },
  { label: 'Admin', email: 'admin@cafeidea.in', password: 'admin123', role: 'ADMIN' },
];

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const redirectByRole = async (userRole) => {
    if (userRole === 'ADMIN') {
      navigate('/admin');
      return;
    }
    if (userRole === 'RESTAURANT_OWNER') {
      try {
        const { data: cafes } = await getMyCafes();
        if (cafes && cafes.length > 0) {
          navigate(`/owner/${cafes[0].id}`);
          return;
        }
      } catch {
        // Fallback to cafes list
      }
    }
    navigate('/restaurants');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      const cleanPassword = password.trim();
      const { data } =
        mode === 'login'
          ? await loginUser({ email: cleanEmail, password: cleanPassword, role })
          : await registerUser({ name: name.trim(), email: cleanEmail, password: cleanPassword, role });

      setAuth({
        token: data.token,
        email: data.email,
        phone: data.phone,
        name: data.name,
        role: data.role,
      });

      toast.success(`Welcome, ${data.name || data.email}`);
      await redirectByRole(data.role);
    } catch (err) {
      const msg = err.response?.data?.message || 'Authentication failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demo) => {
    setMode('login');
    setErrorMsg('');
    setEmail(demo.email);
    setPassword(demo.password);
    setRole(demo.role);
  };

  const visibleRoles = mode === 'register' ? ROLES.filter((r) => r.value !== 'ADMIN') : ROLES;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-[var(--surface)] rounded-[28px] p-8 shadow-resting space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-full bg-[var(--accent)] text-[var(--ink)] inline-flex items-center justify-center">
            <Coffee size={20} strokeWidth={2} />
          </span>
          <div>
            <h1 className="text-[28px] leading-[34px] font-extrabold text-[var(--ink)]">
              CafePoint, <span className="text-[var(--ink-faint)]">welcome back.</span>
            </h1>
          </div>
        </div>

        <SegmentedTabs
          options={[
            { value: 'login', label: 'Sign In' },
            { value: 'register', label: 'Register' },
          ]}
          value={mode}
          onChange={(val) => {
            setMode(val);
            setErrorMsg('');
            if (val === 'register' && role === 'ADMIN') {
              setRole('CUSTOMER');
            }
          }}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="login-name" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                Full Name
              </label>
              <input
                id="login-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sahil Sharma"
                className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)]"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full h-[56px] bg-[var(--surface-muted)] rounded-[16px] px-4 text-[15px] text-[var(--ink)]"
            />
          </div>

          <div>
            <span className="block text-[13px] font-semibold text-[var(--ink)] mb-2">Role</span>
            <div className={`grid gap-2 ${visibleRoles.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {visibleRoles.map((r) => {
                const active = role === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setRole(r.value)}
                    className={`h-[44px] px-3 rounded-full text-[13px] font-semibold transition-colors ease-cafe ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--ink)]'
                        : 'bg-[var(--accent-soft)] text-[var(--ink)] hover:bg-[var(--accent)]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <PrimaryButton withArrow type="submit" disabled={loading} className="w-full justify-between">
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </PrimaryButton>

          {errorMsg && (
            <p className="text-[13px] text-[var(--tag-red-fg)] bg-[var(--tag-red-bg)] rounded-[16px] px-4 py-3 text-center font-medium">
              {errorMsg}
            </p>
          )}
        </form>

        <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-2">
          <span className="text-[12px] text-[var(--ink-faint)]">Quick-fill demo</span>
          <div className="flex gap-1.5">
            {DEMO_CREDENTIALS.map((d) => (
              <button
                key={d.role}
                type="button"
                onClick={() => fillDemo(d)}
                className="h-9 px-3.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[12px] font-semibold text-[var(--ink)] transition-colors ease-cafe"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

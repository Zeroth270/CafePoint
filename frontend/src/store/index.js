import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      email: null,
      phone: null,
      name: null,
      role: null,
      isLoggedIn: false,

      setAuth: ({ token, email, phone = null, name, role }) => {
        if (token) localStorage.setItem('authToken', token);
        set({ token, email, phone, name, role, isLoggedIn: true });
      },
      logout: () => {
        localStorage.removeItem('authToken');
        set({ token: null, email: null, phone: null, name: null, role: null, isLoggedIn: false });
      },
    }),
    { name: 'auth-storage' }
  )
);

const calcTotal = (items) =>
  items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

export const useCartStore = create((set, get) => ({
  items: [],
  restaurantId: null,
  total: 0,

  addItem: (restaurantId, menuItem, quantity = 1) => {
    const { restaurantId: currentRestId } = get();
    const baseItems = currentRestId && currentRestId !== restaurantId ? [] : get().items;
    const existing = baseItems.find((i) => i.id === menuItem.id);
    const nextItems = existing
      ? baseItems.map((i) =>
          i.id === menuItem.id ? { ...i, quantity: i.quantity + quantity } : i
        )
      : [...baseItems, { ...menuItem, quantity }];
    set({ restaurantId, items: nextItems, total: calcTotal(nextItems) });
  },

  removeItem: (itemId) =>
    set((s) => {
      const nextItems = s.items.filter((i) => i.id !== itemId);
      return { items: nextItems, total: calcTotal(nextItems) };
    }),

  updateQuantity: (itemId, quantity) =>
    set((s) => {
      const nextItems =
        quantity <= 0
          ? s.items.filter((i) => i.id !== itemId)
          : s.items.map((i) => (i.id === itemId ? { ...i, quantity } : i));
      return { items: nextItems, total: calcTotal(nextItems) };
    }),

  clearCart: () => set({ items: [], restaurantId: null, total: 0 }),
}));

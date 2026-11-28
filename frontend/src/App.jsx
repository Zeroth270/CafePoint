import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store';

import LoginPage from './pages/LoginPage';
import RestaurantsPage from './pages/RestaurantsPage';
import MenuPage from './pages/MenuPage';
import CartPage from './pages/CartPage';
import OrderStatusPage from './pages/OrderStatusPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import LoyaltyPage from './pages/LoyaltyPage';
import KitchenPage from './pages/KitchenPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import VerifyBillPage from './pages/VerifyBillPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function PrivateRoute({ children, allowedRoles }) {
  const { isLoggedIn, role } = useAuthStore();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/restaurants" replace />;
  }
  return children;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster position="top-center" />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/restaurants" element={<RestaurantsPage />} />
          <Route path="/menu/:restaurantId" element={<MenuPage />} />
          <Route path="/cart" element={<PrivateRoute allowedRoles={['CUSTOMER', 'ADMIN']}><CartPage /></PrivateRoute>} />
          <Route path="/orders/:orderId" element={<PrivateRoute><OrderStatusPage /></PrivateRoute>} />
          <Route path="/orders" element={<PrivateRoute><OrderHistoryPage /></PrivateRoute>} />
          <Route path="/loyalty/:restaurantId" element={<PrivateRoute allowedRoles={['CUSTOMER', 'ADMIN']}><LoyaltyPage /></PrivateRoute>} />
          <Route path="/kitchen/:restaurantId" element={<PrivateRoute allowedRoles={['RESTAURANT_OWNER', 'ADMIN']}><KitchenPage /></PrivateRoute>} />
          <Route path="/owner/:restaurantId" element={<PrivateRoute allowedRoles={['RESTAURANT_OWNER', 'ADMIN']}><OwnerDashboardPage /></PrivateRoute>} />
          <Route path="/verify-bill" element={<PrivateRoute allowedRoles={['RESTAURANT_OWNER', 'ADMIN']}><VerifyBillPage /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute allowedRoles={['ADMIN']}><AdminDashboardPage /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

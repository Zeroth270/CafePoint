import api from '../lib/api';

// Auth
export const loginUser = (data) => api.post('/auth/login', data);
export const registerUser = (data) => api.post('/auth/register', data);
export const sendOtp = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOtp = (phone, otp) => api.post('/auth/verify-otp', { phone, otp });

// Restaurants
export const getRestaurants = () => api.get('/restaurants');
export const getMyCafes = () => api.get('/restaurants/my');
export const getRestaurant = (id) => api.get(`/restaurants/${id}`);
export const createRestaurant = (data) => api.post('/restaurants', data);
export const updateLoyaltyConfig = (id, data) => api.patch(`/restaurants/${id}/loyalty-config`, data);

// Menu
export const getMenu = (restaurantId) => api.get(`/menu/restaurant/${restaurantId}`);
export const addMenuItem = (restaurantId, data) => api.post(`/menu/restaurant/${restaurantId}`, data);
export const updateMenuItem = (itemId, data) => api.put(`/menu/${itemId}`, data);
export const deleteMenuItem = (itemId) => api.delete(`/menu/${itemId}`);

// Orders
export const placeOrder = (data) => api.post('/orders', data);
export const payOrder = (orderId, upiTransactionId) => api.post(`/orders/${orderId}/pay`, { upiTransactionId });
export const getMyOrders = () => api.get('/orders/my');
export const getOrder = (orderId) => api.get(`/orders/${orderId}`);
export const getKitchenOrders = (restaurantId) => api.get(`/orders/kitchen/${restaurantId}`);
export const updateOrderStatus = (orderId, status) => api.patch(`/orders/${orderId}/status`, { status });

// Loyalty
export const getLoyaltyPoints = (restaurantId) => api.get(`/loyalty/restaurant/${restaurantId}`);
export const getLoyaltyTransactions = (restaurantId) => api.get(`/loyalty/restaurant/${restaurantId}/transactions`);

// Billing
export const downloadBillPdf = (orderId) =>
  api.get(`/billing/order/${orderId}/pdf`, { responseType: 'blob' });
export const verifyBill = (orderId, sig) =>
  api.get('/billing/verify', { params: { orderId, sig } });

// Reviews
export const getRestaurantReviews = (restaurantId) => api.get(`/reviews/restaurant/${restaurantId}`);
export const getOrderReview = (orderId) => api.get(`/reviews/order/${orderId}`);
export const submitReview = (data) => api.post('/reviews', data);

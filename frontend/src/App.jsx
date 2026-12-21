import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Products from './pages/Products.jsx'
import Register from './pages/Register.jsx'
import Cart from './pages/Cart.jsx'
import Wishlist from './pages/Wishlist.jsx'
import Checkout from './pages/Checkout.jsx'
import CustomerDashboard from './pages/CustomerDashboard.jsx'
import OrderTracking from './pages/OrderTracking.jsx'
import PaymentSuccess from './pages/PaymentSuccess.jsx'
import PaymentFailed from './pages/PaymentFailed.jsx'
import Notifications from './pages/Notifications.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import AdminAnalytics from './pages/AdminAnalytics.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import NotificationProvider from './context/NotificationContext.jsx'

function App() {
	return (
		<BrowserRouter>
			<AuthProvider>
				<CartProvider>
					<NotificationProvider>
						<Routes>
							<Route path="/" element={<Home />} />
							<Route path="/products" element={<Products />} />
							<Route path="/cart" element={<Cart />} />
							<Route path="/checkout" element={<Checkout />} />
							<Route path="/payment-success/:orderId" element={<PaymentSuccess />} />
							<Route path="/payment-failed" element={<PaymentFailed />} />
							<Route path="/orders" element={<CustomerDashboard />} />
							<Route path="/track-order" element={<OrderTracking />} />
							<Route path="/track-order/:orderId" element={<OrderTracking />} />
							<Route path="/notifications" element={<Notifications />} />
							<Route path="/admin/orders" element={<AdminDashboard />} />
							<Route path="/admin/analytics" element={<AdminAnalytics />} />
							<Route path="/wishlist" element={<Wishlist />} />
							<Route path="/login" element={<Login />} />
							<Route path="/register" element={<Register />} />
							<Route path="*" element={<Navigate to="/" replace />} />
						</Routes>
					</NotificationProvider>
				</CartProvider>
			</AuthProvider>
		</BrowserRouter>
	)
}

export default App

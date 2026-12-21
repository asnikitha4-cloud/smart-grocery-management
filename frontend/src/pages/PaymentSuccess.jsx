import { Link, useParams } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const ORDERS_STORAGE_KEY = 'smart-grocery-orders'

function findOrder(orderId, email) {
	if (!email) return null
	try {
		const orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
		return Array.isArray(orders)
			? orders.find((order) => String(order.orderId) === orderId && order.customerEmail?.toLowerCase() === email.toLowerCase())
			: null
	} catch {
		return null
	}
}

function formatAddress(address) {
	if (!address || typeof address !== 'object') return 'Delivery address unavailable'
	return [address.houseNumber, address.streetAddress, address.city, address.state, address.pinCode]
		.filter(Boolean)
		.join(', ') || 'Delivery address unavailable'
}

function formatDate(value) {
	if (!value) return 'Date unavailable'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function PaymentSuccess() {
	const { orderId } = useParams()
	const { currentUser } = useAuth()
	const order = findOrder(orderId, currentUser?.email)

	return (
		<div className="payment-result-shell">
			<Navbar />
			<main className="payment-result-main">
				{order ? (
					<section className="payment-success-panel page-width" aria-labelledby="payment-success-title">
						<div className="payment-result-mark success-mark" aria-hidden="true">✓</div>
						<p className="section-kicker">All set for delivery</p>
						<h1 id="payment-success-title">Your Order Has Been Placed Successfully!</h1>
						<p className="payment-result-intro">We’ve saved your order in this browser. You can check its status any time.</p>
						<div className="confirmation-order-id"><span>Order ID</span><strong>{order.orderId}</strong></div>
						<div className="confirmation-details">
							<div><span>Payment method</span><strong>{order.paymentMethod}</strong></div>
							<div><span>Total amount</span><strong>${Number(order.totalAmount || 0).toFixed(2)}</strong></div>
							<div><span>Order date</span><strong>{formatDate(order.orderDate)}</strong></div>
							<div className="confirmation-address"><span>Delivery address</span><strong>{formatAddress(order.deliveryAddress)}</strong></div>
						</div>
						<div className="confirmation-items">
							<h2>Items in your order</h2>
							{order.items.map((item, index) => (
								<div className="confirmation-item" key={`${item.name}-${index}`}>
									<span>{item.name} × {item.quantity}</span>
									<strong>${(Number(item.price) * Number(item.quantity)).toFixed(2)}</strong>
								</div>
							))}
						</div>
						{order.paymentStatus === 'Pay on delivery' && <p className="cod-confirmation-note">Payment is due when your groceries arrive. No online payment was taken.</p>}
						<div className="payment-result-actions">
							<Link className="button button-primary" to="/products">Continue Shopping <span aria-hidden="true">↗</span></Link>
							<Link className="button button-outline" to="/orders">View My Orders</Link>
						</div>
					</section>
				) : (
					<section className="payment-result-panel page-width" aria-labelledby="missing-order-title">
						<h1 id="missing-order-title">Order details are unavailable</h1>
						<p>This order ID is not saved in this browser.</p>
						<Link className="button button-primary" to="/orders">View My Orders</Link>
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default PaymentSuccess
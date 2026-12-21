import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const ORDERS_STORAGE_KEY = 'smart-grocery-orders'
const ORDER_FILTERS = ['All', 'Active', 'Delivered', 'Cancelled']
const CANCELLABLE_STATUSES = ['order placed', 'confirmed', 'order confirmed']

function readOrders() {
	try {
		const orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
		return Array.isArray(orders) ? orders.filter((order) => order && (order.orderId || order.id)) : []
	} catch {
		return []
	}
}

function getOrderItems(order) {
	return Array.isArray(order.items) ? order.items : Array.isArray(order.products) ? order.products : []
}

function getOrderTotal(order) {
	return Number(order.totalAmount ?? order.total ?? order.amount ?? 0)
}

function formatOrderDate(value) {
	if (!value) return 'Date unavailable'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function getPaymentLabel(value) {
	if (value === 'cod') return 'Cash on Delivery'
	if (value === 'online') return 'Online Payment'
	return value || 'Not specified'
}

function CustomerDashboard() {
	const { currentUser } = useAuth()
	const [orders, setOrders] = useState(readOrders)
	const [activeFilter, setActiveFilter] = useState('All')
	const [cancelMessage, setCancelMessage] = useState('')

	useEffect(() => {
		const refreshOrders = () => setOrders(readOrders())
		window.addEventListener('storage', refreshOrders)
		window.addEventListener('smart-grocery-orders-updated', refreshOrders)
		return () => {
			window.removeEventListener('storage', refreshOrders)
			window.removeEventListener('smart-grocery-orders-updated', refreshOrders)
		}
	}, [])
	const userOrders = currentUser
		? orders.filter((order) => order.customerEmail?.toLowerCase() === currentUser.email.toLowerCase())
		: []
	const sortedOrders = userOrders.slice().sort((first, second) => {
		const firstDate = new Date(first.orderDate || first.createdAt || 0).getTime() || 0
		const secondDate = new Date(second.orderDate || second.createdAt || 0).getTime() || 0
		return secondDate - firstDate
	})
	const filteredOrders = sortedOrders.filter((order) => {
		const status = (order.status || 'Order Placed').toLowerCase()
		if (activeFilter === 'Active') return status !== 'delivered' && status !== 'cancelled'
		if (activeFilter === 'Delivered') return status === 'delivered'
		if (activeFilter === 'Cancelled') return status === 'cancelled'
		return true
	})

	function cancelOrder(orderId) {
		const updatedOrders = orders.map((order) => {
			const belongsToUser = order.customerEmail?.toLowerCase() === currentUser?.email.toLowerCase()
			const isCancellable = CANCELLABLE_STATUSES.includes((order.status || 'Order Placed').toLowerCase())
			if (String(order.orderId ?? order.id) !== orderId || !belongsToUser || !isCancellable) return order
			return { ...order, status: 'Cancelled', cancelledAt: new Date().toISOString() }
		})

		setOrders(updatedOrders)
		localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updatedOrders))
		window.dispatchEvent(new Event('smart-grocery-orders-updated'))
		setCancelMessage(`Order ${orderId} was cancelled.`)
	}

	return (
		<div className="orders-page-shell">
			<Navbar />
			<main className="orders-main">
				<section className="orders-heading page-width">
					<p className="section-kicker"><span /> Your grocery journey</p>
					<div className="orders-heading-row">
						<div>
							<h1>My Orders</h1>
							<p>Keep up with the good things headed your way.</p>
						</div>
						<Link className="text-link" to="/track-order">Track an order <span aria-hidden="true">↗</span></Link>
					</div>
				</section>

				{!currentUser ? (
					<section className="empty-orders page-width" aria-labelledby="orders-login-title">
						<h2 id="orders-login-title">Sign in to view your orders.</h2>
						<p>Orders are shown only for the email in your current demo session.</p>
						<Link className="button button-primary" to="/login">Login <span aria-hidden="true">↗</span></Link>
					</section>
				) : userOrders.length === 0 ? (
					<section className="empty-orders page-width" aria-labelledby="empty-orders-title">
						<div className="empty-orders-mark" aria-hidden="true">01</div>
						<h2 id="empty-orders-title">No orders yet.</h2>
						<p>Once an order is saved, its details and status will appear here.</p>
						<Link className="button button-primary" to="/products">Start shopping <span aria-hidden="true">↗</span></Link>
					</section>
				) : (
					<section className="orders-list page-width" aria-label="Order history">
						<div className="orders-list-heading">
							<h2>Order history</h2>
							<span>{filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}</span>
						</div>
						<div className="order-filters" role="group" aria-label="Filter orders">
							{ORDER_FILTERS.map((filter) => (
								<button className={activeFilter === filter ? 'is-active' : ''} type="button" aria-pressed={activeFilter === filter} key={filter} onClick={() => setActiveFilter(filter)}>{filter}</button>
							))}
						</div>
						{cancelMessage && <p className="order-cancel-message" role="status">{cancelMessage}</p>}
						{filteredOrders.length === 0 ? (
							<p className="no-filtered-orders">No {activeFilter.toLowerCase()} orders to show.</p>
						) : filteredOrders.map((order) => {
							const orderId = String(order.orderId ?? order.id)
							const orderItems = getOrderItems(order)
							const paymentMethod = getPaymentLabel(order.paymentMethod)
							const orderStatus = order.status || 'Order Placed'
							const canCancel = CANCELLABLE_STATUSES.includes(orderStatus.toLowerCase())
							return (
								<article className="order-history-item" key={orderId}>
									<div className="order-history-topline">
										<div><span>Order ID</span><strong>{orderId}</strong></div>
											<span className={`order-status-chip${orderStatus === 'Cancelled' ? ' status-cancelled' : ''}`}>{orderStatus}</span>
									</div>
									<div className="order-history-details">
										<div><span>Order date</span><strong>{formatOrderDate(order.orderDate || order.createdAt)}</strong></div>
										<div><span>Products</span><strong>{orderItems.map((item) => `${item.name || item.productName || 'Product'} × ${item.quantity || 1}`).join(', ') || 'No item details'}</strong></div>
											<div><span>Payment</span><strong>{paymentMethod}</strong></div>
											<div><span>Payment status</span><strong>{order.paymentStatus || 'Status unavailable'}</strong></div>
										<div><span>Total amount</span><strong>${getOrderTotal(order).toFixed(2)}</strong></div>
									</div>
										<div className="order-actions">
											<Link className="view-order-button" to={`/track-order/${encodeURIComponent(orderId)}`}>View Details <span aria-hidden="true">↗</span></Link>
											<Link className="track-order-button" to={`/track-order/${encodeURIComponent(orderId)}`}>Track Order</Link>
											{canCancel && <button className="cancel-order-button" type="button" onClick={() => cancelOrder(orderId)}>Cancel Order</button>}
										</div>
								</article>
							)
						})}
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default CustomerDashboard

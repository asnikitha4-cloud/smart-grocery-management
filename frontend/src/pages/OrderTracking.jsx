import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const ORDERS_STORAGE_KEY = 'smart-grocery-orders'
const TRACKING_STAGES = ['Order Placed', 'Confirmed', 'Preparing / Packed', 'Out for Delivery', 'Delivered']

function readOrders() {
	try {
		const orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
		return Array.isArray(orders) ? orders.filter((order) => order && (order.orderId || order.id)) : []
	} catch {
		return []
	}
}

function findOrder(orderId, email) {
	if (!email) return null
	const normalizedId = orderId.trim().toLowerCase()
	return readOrders().find((order) => (
		String(order.orderId ?? order.id).toLowerCase() === normalizedId
		&& order.customerEmail?.toLowerCase() === email.toLowerCase()
	)) || null
}

function getOrderItems(order) {
	return Array.isArray(order.items) ? order.items : Array.isArray(order.products) ? order.products : []
}

function getOrderTotal(order) {
	return Number(order.totalAmount ?? order.total ?? order.amount ?? 0)
}

function formatDate(value) {
	if (!value) return 'Date unavailable'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()
}

function formatAddress(address) {
	if (typeof address === 'string') return address
	if (!address || typeof address !== 'object') return 'Delivery address unavailable'
	return [address.houseNumber, address.streetAddress, address.city, address.state, address.pinCode]
		.filter(Boolean)
		.join(', ') || 'Delivery address unavailable'
}

function paymentLabel(value) {
	if (value === 'cod') return 'Cash on Delivery'
	if (value === 'online') return 'Online Payment'
	if (value === 'upi') return 'UPI Payment'
	if (value === 'debit-card') return 'Debit Card'
	if (value === 'credit-card') return 'Credit Card'
	if (value === 'net-banking') return 'Net Banking'
	return value || 'Not specified'
}

function OrderTracking() {
	const { orderId } = useParams()
	const { currentUser } = useAuth()
	const [searchId, setSearchId] = useState(orderId || '')
	const [order, setOrder] = useState(() => orderId ? findOrder(orderId, currentUser?.email) : null)
	const [searched, setSearched] = useState(Boolean(orderId))
	const [searchError, setSearchError] = useState('')

	useEffect(() => {
		if (orderId) {
			setSearchId(orderId)
			setOrder(findOrder(orderId, currentUser?.email))
			setSearched(true)
			setSearchError('')
		}
	}, [orderId, currentUser?.email])

	useEffect(() => {
		function refreshCurrentOrder() {
			if (orderId && currentUser?.email) setOrder(findOrder(orderId, currentUser.email))
		}

		window.addEventListener('storage', refreshCurrentOrder)
		window.addEventListener('focus', refreshCurrentOrder)
		window.addEventListener('smart-grocery-orders-updated', refreshCurrentOrder)
		return () => {
			window.removeEventListener('storage', refreshCurrentOrder)
			window.removeEventListener('focus', refreshCurrentOrder)
			window.removeEventListener('smart-grocery-orders-updated', refreshCurrentOrder)
		}
	}, [orderId, currentUser?.email])

	function handleSearch(event) {
		event.preventDefault()
		if (!searchId.trim()) {
			setOrder(null)
			setSearched(true)
			setSearchError('Enter an order ID to look up your order.')
			return
		}

		const foundOrder = findOrder(searchId, currentUser?.email)
		setOrder(foundOrder)
		setSearched(true)
		setSearchError(foundOrder ? '' : currentUser ? 'We could not find an order with that ID.' : 'Sign in to look up your orders.')
	}

	const currentStatus = order?.status || 'Order Placed'
	const normalizedStatus = currentStatus === 'Pending'
		? 'Order Placed'
		: currentStatus === 'Order Confirmed'
		? 'Confirmed'
		: ['Order Packed', 'Packed', 'Preparing'].includes(currentStatus)
			? 'Preparing / Packed'
			: currentStatus
	const currentStageIndex = TRACKING_STAGES.findIndex((stage) => stage.toLowerCase() === normalizedStatus.toLowerCase())
	const estimatedDelivery = order?.estimatedDelivery || order?.estimatedDeliveryDate || order?.deliveryDate
	const deliveryAddress = order ? formatAddress(order.deliveryAddress || order.address) : ''
	const orderItems = order ? getOrderItems(order) : []

	return (
		<div className="tracking-page-shell">
			<Navbar />
			<main className="tracking-main">
				<section className="tracking-heading page-width">
					<p className="section-kicker"><span /> From our shelves to your door</p>
					<h1>Track your order</h1>
					<p>Enter the order ID from your order details to see its latest status.</p>
					<form className="tracking-search" onSubmit={handleSearch}>
						<label className="visually-hidden" htmlFor="tracking-order-id">Order ID</label>
						<input id="tracking-order-id" type="search" value={searchId} onChange={(event) => setSearchId(event.target.value)} placeholder="e.g. FC-2026-123456" />
						<button type="submit">Find Order <span aria-hidden="true">↗</span></button>
					</form>
					{searchError && <p className="tracking-search-error" role="alert">{searchError}</p>}
				</section>

				{order && (
					<section className="tracking-content page-width" aria-label="Order tracking details">
						<div className="tracking-order-heading">
							<div>
								<span>Order ID</span>
								<h2>{order.orderId || order.id}</h2>
								<p className="tracking-order-date">Placed {formatDate(order.orderDate || order.createdAt)}</p>
							</div>
							<span className="order-status-chip">{currentStatus}</span>
						</div>

						{normalizedStatus === 'Cancelled' ? (
							<p className="tracking-cancelled-banner" role="status">This order was cancelled.</p>
						) : normalizedStatus === 'Delivered' ? (
							<p className="tracking-delivered-banner" role="status">Delivery complete. Your groceries have arrived.</p>
						) : <div className="tracking-timeline" aria-label={`Current status: ${currentStatus}`}>
							{TRACKING_STAGES.map((stage, index) => {
								const stageIsComplete = currentStageIndex >= 0 && index < currentStageIndex
								const stageIsCurrent = currentStageIndex === index
								return (
									<div className={`timeline-stage${stageIsComplete ? ' is-complete' : ''}${stageIsCurrent ? ' is-current' : ''}`} key={stage}>
										<span className="timeline-marker">{stageIsComplete ? '✓' : index + 1}</span>
										<span className="timeline-label">{stage}</span>
									</div>
								)
							})}
						</div>}

						<div className="tracking-details-grid">
							<section className="tracking-detail-panel" aria-labelledby="tracking-items-title">
								<h3 id="tracking-items-title">Ordered products</h3>
								{orderItems.length ? orderItems.map((item, index) => (
									<p className="tracking-product-line" key={`${item.name || item.productName || 'product'}-${index}`}>
										<span>{item.name || item.productName || 'Product'} × {item.quantity || 1}</span>
										<strong>{Number.isFinite(Number(item.price)) ? `$${(Number(item.price) * (Number(item.quantity) || 1)).toFixed(2)}` : ''}</strong>
									</p>
								)) : <p className="tracking-muted">Product details are unavailable.</p>}
								<div className="tracking-total"><span>Total amount</span><strong>${getOrderTotal(order).toFixed(2)}</strong></div>
							</section>
							<section className="tracking-detail-panel" aria-labelledby="tracking-delivery-title">
								<h3 id="tracking-delivery-title">Delivery details</h3>
								<p className="tracking-detail-label">Address</p>
								<p className="tracking-address">{deliveryAddress}</p>
								<p className="tracking-detail-label">Payment method</p>
								<p className="tracking-address">{paymentLabel(order.paymentMethod)}</p>
								<p className="tracking-detail-label">Payment status</p>
								<p className="tracking-address">{order.paymentStatus || 'Status unavailable'}</p>
								{estimatedDelivery && <p className="estimated-delivery">Estimated delivery: <strong>{formatDate(estimatedDelivery)}</strong></p>}
							</section>
						</div>
						<Link className="back-to-orders" to="/orders">← Back to Orders</Link>
					</section>
				)}

				{!order && !searched && (
					<p className="tracking-hint page-width">You can also open an order directly from <Link to="/orders">My Orders</Link>.</p>
				)}
				{!order && searched && !searchError && (
					<section className="tracking-no-result page-width" role="status">
						<h2>Order not found</h2>
						<p>Check the ID and try again, or see your saved orders.</p>
						<Link to="/orders">View My Orders</Link>
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default OrderTracking

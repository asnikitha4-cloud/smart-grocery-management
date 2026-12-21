import { useEffect, useMemo, useState } from 'react'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const ORDERS_STORAGE_KEY = 'smart-grocery-orders'
const PAGE_SIZE = 8
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled']
const ORDER_FILTERS = ['All', 'Pending', 'Confirmed', 'Delivered', 'Cancelled']

function readOrders() {
	try {
		const orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
		return Array.isArray(orders) ? orders.filter((order) => order && (order.orderId || order.id)) : []
	} catch {
		return []
	}
}

function getOrderId(order) {
	return String(order.orderId ?? order.id ?? '')
}

function getItems(order) {
	return Array.isArray(order.items) ? order.items : Array.isArray(order.products) ? order.products : []
}

function getTotal(order) {
	return Number(order.totalAmount ?? order.total ?? order.amount ?? 0)
}

function getOrderDate(order) {
	const date = new Date(order.orderDate || order.createdAt || 0)
	return Number.isNaN(date.getTime()) || !order.orderDate && !order.createdAt ? 'Date unavailable' : date.toLocaleString()
}

function formatAddress(address) {
	if (typeof address === 'string') return address
	if (!address || typeof address !== 'object') return 'Address unavailable'
	return [address.houseNumber, address.streetAddress, address.city, address.state, address.pinCode].filter(Boolean).join(', ') || 'Address unavailable'
}

function matchesStatusFilter(order, filter) {
	if (filter === 'All') return true
	const status = String(order.status || 'Pending').toLowerCase()
	if (filter === 'Pending') return status === 'pending' || status === 'order placed'
	if (filter === 'Confirmed') return status === 'confirmed' || status === 'order confirmed'
	if (filter === 'Delivered') return status === 'delivered'
	if (filter === 'Cancelled') return status === 'cancelled' || status === 'canceled'
	return true
}

function getStatusControlValue(status) {
	if (status === 'Order Placed' || !status) return 'Pending'
	if (status === 'Order Confirmed') return 'Confirmed'
	if (status === 'Order Packed' || status === 'Preparing / Packed') return 'Packed'
	return ORDER_STATUSES.includes(status) ? status : 'Pending'
}

function AdminDashboard() {
	const { currentUser } = useAuth()
	const [orders, setOrders] = useState(readOrders)
	const [searchTerm, setSearchTerm] = useState('')
	const [statusFilter, setStatusFilter] = useState('All')
	const [page, setPage] = useState(1)
	const [expandedOrderId, setExpandedOrderId] = useState('')
	const [notice, setNotice] = useState('')
	const isAuthorized = ['admin', 'staff'].includes(String(currentUser?.role || '').toLowerCase())

	useEffect(() => {
		const refreshOrders = () => setOrders(readOrders())
		window.addEventListener('storage', refreshOrders)
		window.addEventListener('smart-grocery-orders-updated', refreshOrders)
		return () => {
			window.removeEventListener('storage', refreshOrders)
			window.removeEventListener('smart-grocery-orders-updated', refreshOrders)
		}
	}, [])

	const filteredOrders = useMemo(() => {
		const normalizedSearch = searchTerm.trim().toLowerCase()
		return orders
			.filter((order) => matchesStatusFilter(order, statusFilter))
			.filter((order) => !normalizedSearch
				|| getOrderId(order).toLowerCase().includes(normalizedSearch)
				|| String(order.customerName || '').toLowerCase().includes(normalizedSearch))
			.sort((first, second) => new Date(second.orderDate || second.createdAt || 0) - new Date(first.orderDate || first.createdAt || 0))
	}, [orders, searchTerm, statusFilter])
	const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
	const currentPage = Math.min(page, pageCount)
	const visibleOrders = filteredOrders.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

	function updateStatus(order, nextStatus) {
		const orderId = getOrderId(order)
		if (!isAuthorized || !orderId || order.status === nextStatus) return

		const updatedAt = new Date().toISOString()
		const updatedOrders = orders.map((savedOrder) => getOrderId(savedOrder) === orderId
			? {
				...savedOrder,
				status: nextStatus,
				statusUpdatedAt: updatedAt,
				statusUpdatedBy: currentUser.email,
				statusHistory: [...(Array.isArray(savedOrder.statusHistory) ? savedOrder.statusHistory : []), { status: nextStatus, updatedAt, updatedBy: currentUser.email }],
			}
			: savedOrder)

		localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updatedOrders))
		setOrders(updatedOrders)
		window.dispatchEvent(new Event('smart-grocery-orders-updated'))
		setNotice(`Order ${orderId} updated to ${nextStatus}.`)
	}

	if (!isAuthorized) {
		return (
			<div className="admin-orders-shell">
				<Navbar />
				<main className="admin-orders-main">
					<section className="admin-access-denied page-width" role="alert">
						<h1>Admin access required</h1>
						<p>Only an authenticated Admin or Staff account can manage orders.</p>
						<p className="admin-demo-security-note">This demo page checks the session role in the frontend. A real deployment must also enforce this role on the backend.</p>
					</section>
				</main>
				<Footer />
			</div>
		)
	}

	return (
		<div className="admin-orders-shell">
			<Navbar />
			<main className="admin-orders-main">
				<section className="admin-orders-heading page-width">
					<p className="section-kicker"><span /> Store operations</p>
					<div className="admin-orders-title-row"><div><h1>Order Management</h1><p>Search customer orders and update their current fulfillment status.</p></div><Link className="text-link" to="/admin/analytics">View Analytics <span aria-hidden="true">↗</span></Link></div>
				</section>
				<section className="admin-orders-content page-width" aria-label="Manage customer orders">
					<div className="admin-orders-toolbar">
						<label className="admin-order-search">
							<span className="visually-hidden">Search by order ID or customer name</span>
							<input type="search" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1) }} placeholder="Search order ID or customer" />
						</label>
						<div className="order-filters" role="group" aria-label="Filter orders by status">
							{ORDER_FILTERS.map((filter) => (
								<button className={statusFilter === filter ? 'is-active' : ''} type="button" aria-pressed={statusFilter === filter} key={filter} onClick={() => { setStatusFilter(filter); setPage(1) }}>{filter}</button>
							))}
						</div>
					</div>
					{notice && <p className="order-cancel-message" role="status">{notice}</p>}
					<div className="admin-order-results-heading"><h2>Customer orders</h2><span>{filteredOrders.length} total</span></div>
					{visibleOrders.length === 0 ? (
						<p className="admin-orders-empty">No orders match your search.</p>
					) : visibleOrders.map((order) => {
						const orderId = getOrderId(order)
						const orderItems = getItems(order)
						const expanded = expandedOrderId === orderId
						return (
							<article className="admin-order-card" key={orderId}>
								<div className="admin-order-card-top">
									<div><span>Order ID</span><strong>{orderId}</strong></div>
									<span className={`order-status-chip${order.status === 'Cancelled' ? ' status-cancelled' : ''}`}>{order.status || 'Pending'}</span>
								</div>
								<div className="admin-order-summary-grid">
									<div><span>Customer</span><strong>{order.customerName || 'Name unavailable'}</strong></div>
									<div><span>Order date</span><strong>{getOrderDate(order)}</strong></div>
									<div><span>Products</span><strong>{orderItems.map((item) => `${item.name || item.productName || 'Product'} × ${item.quantity || 1}`).join(', ') || 'No item details'}</strong></div>
									<div><span>Total amount</span><strong>${getTotal(order).toFixed(2)}</strong></div>
									<div><span>Payment</span><strong>{order.paymentMethod || 'Not specified'}</strong></div>
									<div><span>Payment status</span><strong>{order.paymentStatus || 'Status unavailable'}</strong></div>
									<div className="admin-order-address"><span>Delivery address</span><strong>{formatAddress(order.deliveryAddress || order.address)}</strong></div>
								</div>
								<div className="admin-order-controls">
									<button className="admin-view-details" type="button" aria-expanded={expanded} onClick={() => setExpandedOrderId(expanded ? '' : orderId)}>{expanded ? 'Hide Details' : 'View Order Details'}</button>
									<label>
										<span>Update status</span>
										<select value={getStatusControlValue(order.status)} onChange={(event) => updateStatus(order, event.target.value)}>
											{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
										</select>
									</label>
								</div>
								{expanded && <div className="admin-order-expanded"><p><strong>Customer email:</strong> {order.customerEmail || 'Not available'}</p><p><strong>Phone:</strong> {order.phone || 'Not available'}</p><p><strong>Delivery instructions:</strong> {order.deliveryInstructions || 'None'}</p></div>}
							</article>
						)
					})}
					{pageCount > 1 && <div className="admin-pagination"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button></div>}
				</section>
			</main>
			<Footer />
		</div>
	)
}

export default AdminDashboard

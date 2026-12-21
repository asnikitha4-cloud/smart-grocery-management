import { useEffect, useMemo, useState } from 'react'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { products } from './Products.jsx'

const ORDERS_STORAGE_KEY = 'smart-grocery-orders'
const PAGE_SIZE = 8
const STATUS_GROUPS = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled']

function readOrders() {
	const savedOrders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
	if (!Array.isArray(savedOrders)) throw new Error('Saved orders data is not a list.')
	return savedOrders.filter((order) => order && (order.orderId || order.id))
}

function orderId(order) {
	return String(order.orderId ?? order.id ?? '')
}

function getItems(order) {
	return Array.isArray(order.items) ? order.items : Array.isArray(order.products) ? order.products : []
}

function getAmount(order) {
	return Number(order.totalAmount ?? order.total ?? order.amount ?? 0)
}

function getOrderDate(order) {
	const date = new Date(order.orderDate || order.createdAt || '')
	return Number.isNaN(date.getTime()) ? null : date
}

function normalizeStatus(value) {
	const status = String(value || 'Pending').toLowerCase().replace(/\s+/g, ' ').trim()
	if (status === 'order placed' || status === 'pending') return 'Pending'
	if (status === 'order confirmed' || status === 'confirmed') return 'Confirmed'
	if (status === 'order packed' || status === 'preparing' || status === 'preparing / packed' || status === 'packed') return 'Packed'
	if (status === 'out for delivery') return 'Out for Delivery'
	if (status === 'delivered') return 'Delivered'
	if (status === 'cancelled' || status === 'canceled') return 'Cancelled'
	return 'Pending'
}

function isRevenueOrder(order) {
	const orderStatus = normalizeStatus(order.status)
	const paymentStatus = String(order.paymentStatus || '').toLowerCase().trim()
	const paymentMethod = String(order.paymentMethod || '').toLowerCase()
	const isFailed = ['failed', 'payment failed', 'declined', 'unsuccessful', 'cancelled', 'canceled'].includes(paymentStatus)
	if (orderStatus === 'Cancelled' || isFailed) return false

	const isPaid = ['paid', 'payment successful', 'succeeded', 'successful', 'captured', 'completed'].includes(paymentStatus)
	const deliveredCod = (paymentMethod === 'cod' || paymentMethod.includes('cash on delivery')) && orderStatus === 'Delivered'
	return isPaid || deliveredCod
}

function getStatusCount(orders, status) {
	return orders.filter((order) => normalizeStatus(order.status) === status).length
}

function formatCurrency(value) {
	return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

function getWeekStart(date) {
	const weekStart = new Date(date)
	weekStart.setHours(0, 0, 0, 0)
	weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
	return weekStart
}

function makeSalesSeries(orders, period) {
	const grouped = new Map()
	for (const order of orders) {
		const date = getOrderDate(order)
		if (!date) continue

		let key
		let label
		if (period === 'daily') {
			key = date.toISOString().slice(0, 10)
			label = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
		} else if (period === 'weekly') {
			const weekStart = getWeekStart(date)
			key = weekStart.toISOString().slice(0, 10)
			label = `Week of ${weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
		} else {
			key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
			label = date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
		}

		const current = grouped.get(key) || { key, label, amount: 0 }
		current.amount += getAmount(order)
		grouped.set(key, current)
	}
	return [...grouped.values()].sort((first, second) => first.key.localeCompare(second.key)).slice(-8)
}

function csvCell(value) {
	let text = String(value ?? '')
	if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
	return `"${text.replaceAll('"', '""')}"`
}

function downloadCsv(orders) {
	const headings = ['Order ID', 'Customer', 'Customer Email', 'Order Date', 'Products', 'Total Amount', 'Payment Method', 'Payment Status', 'Order Status']
	const rows = orders.map((order) => [
		orderId(order),
		order.customerName,
		order.customerEmail,
		getOrderDate(order)?.toISOString() || '',
		getItems(order).map((item) => `${item.name || item.productName || 'Product'} x ${item.quantity || 1}`).join('; '),
		getAmount(order).toFixed(2),
		order.paymentMethod,
		order.paymentStatus,
		order.status,
	])
	const csv = [headings, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
	const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
	const link = document.createElement('a')
	link.href = url
	link.download = 'smart-grocery-analytics.csv'
	link.click()
	URL.revokeObjectURL(url)
}

function AdminAnalytics() {
	const { currentUser } = useAuth()
	const [orders, setOrders] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [searchTerm, setSearchTerm] = useState('')
	const [statusFilter, setStatusFilter] = useState('All')
	const [startDate, setStartDate] = useState('')
	const [endDate, setEndDate] = useState('')
	const [period, setPeriod] = useState('daily')
	const [page, setPage] = useState(1)
	const isAuthorized = ['admin', 'staff'].includes(String(currentUser?.role || '').toLowerCase())

	useEffect(() => {
		const refreshOrders = () => {
			try {
				setOrders(readOrders())
				setLoadError('')
			} catch {
				setLoadError('Saved order data could not be read. Check the browser storage and try again.')
			} finally {
				setIsLoading(false)
			}
		}
		refreshOrders()
		window.addEventListener('storage', refreshOrders)
		window.addEventListener('smart-grocery-orders-updated', refreshOrders)
		return () => {
			window.removeEventListener('storage', refreshOrders)
			window.removeEventListener('smart-grocery-orders-updated', refreshOrders)
		}
	}, [])

	const filteredOrders = useMemo(() => {
		const normalizedSearch = searchTerm.trim().toLowerCase()
		return orders.filter((order) => {
			const date = getOrderDate(order)
			const dateKey = date?.toISOString().slice(0, 10)
			const matchesDate = (!startDate || dateKey && dateKey >= startDate) && (!endDate || dateKey && dateKey <= endDate)
			const matchesStatus = statusFilter === 'All' || normalizeStatus(order.status) === statusFilter
			const matchesSearch = !normalizedSearch
				|| orderId(order).toLowerCase().includes(normalizedSearch)
				|| String(order.customerName || '').toLowerCase().includes(normalizedSearch)
			return matchesDate && matchesStatus && matchesSearch
		}).sort((first, second) => (getOrderDate(second)?.getTime() || 0) - (getOrderDate(first)?.getTime() || 0))
	}, [orders, searchTerm, statusFilter, startDate, endDate])

	const revenueOrders = filteredOrders.filter(isRevenueOrder)
	const totalRevenue = revenueOrders.reduce((total, order) => total + getAmount(order), 0)
	const totalSales = revenueOrders.reduce((total, order) => total + getItems(order).reduce((count, item) => count + (Number(item.quantity) || 1), 0), 0)
	const salesSeries = makeSalesSeries(revenueOrders, period)
	const maximumSales = Math.max(...salesSeries.map((point) => point.amount), 1)
	const statusDistribution = STATUS_GROUPS.map((status) => ({ status, count: getStatusCount(filteredOrders, status) }))
	const maximumStatusCount = Math.max(...statusDistribution.map((item) => item.count), 1)
	const topProducts = [...revenueOrders.reduce((totals, order) => {
		for (const item of getItems(order)) {
			const name = item.name || item.productName || 'Product'
			totals.set(name, (totals.get(name) || 0) + (Number(item.quantity) || 1))
		}
		return totals
	}, new Map())].map(([name, quantity]) => ({ name, quantity })).sort((first, second) => second.quantity - first.quantity).slice(0, 5)
	const lowStockProducts = products.filter((product) => product.availabilityType === 'low'
		|| Number.isFinite(Number(product.stockQuantity)) && Number(product.stockQuantity) <= Number(product.reorderLevel || 5))
	const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
	const visibleOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
	const summaryCards = [
		{ label: 'Total Sales', value: totalSales.toLocaleString(), detail: 'units from recognized sales' },
		{ label: 'Total Orders', value: filteredOrders.length.toLocaleString(), detail: 'in selected filters' },
		{ label: 'Total Revenue', value: formatCurrency(totalRevenue), detail: 'paid online or delivered COD' },
		{ label: 'Pending Orders', value: getStatusCount(filteredOrders, 'Pending').toLocaleString(), detail: 'awaiting confirmation' },
		{ label: 'Delivered Orders', value: getStatusCount(filteredOrders, 'Delivered').toLocaleString(), detail: 'completed deliveries' },
		{ label: 'Cancelled Orders', value: getStatusCount(filteredOrders, 'Cancelled').toLocaleString(), detail: 'cancelled orders' },
	]

	function resetFilters() {
		setSearchTerm('')
		setStatusFilter('All')
		setStartDate('')
		setEndDate('')
		setPage(1)
	}

	if (!isAuthorized) {
		return (
			<div className="admin-analytics-shell">
				<Navbar />
				<main className="admin-analytics-main">
					<section className="admin-access-denied page-width" role="alert">
						<h1>Admin access required</h1>
						<p>Only an authenticated Admin or Staff account can view analytics.</p>
						<p className="admin-demo-security-note">This demo checks the session role in the frontend. A real deployment must also enforce this role on the backend.</p>
					</section>
				</main>
				<Footer />
			</div>
		)
	}

	return (
		<div className="admin-analytics-shell">
			<Navbar />
			<main className="admin-analytics-main">
				<div className="admin-analytics-heading page-width">
					<p className="section-kicker"><span /> Store performance</p>
					<div className="admin-analytics-title-row">
						<div><h1>Sales Analytics</h1><p>Reports from saved demo orders and the current grocery catalogue.</p></div>
						<button className="analytics-export-button" type="button" disabled={!filteredOrders.length} onClick={() => downloadCsv(filteredOrders)}>Export CSV <span aria-hidden="true">↓</span></button>
					</div>
				</div>

				<section className="analytics-filters page-width" aria-label="Analytics filters">
					<label><span>Date from</span><input type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1) }} /></label>
					<label><span>Date to</span><input type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1) }} /></label>
					<label><span>Order status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}><option>All</option>{STATUS_GROUPS.map((status) => <option key={status}>{status}</option>)}</select></label>
					<label className="analytics-search"><span>Search orders</span><input type="search" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1) }} placeholder="Order ID or customer" /></label>
					<button className="analytics-reset-button" type="button" onClick={resetFilters}>Reset</button>
				</section>

				{isLoading ? (
					<section className="analytics-state page-width" aria-live="polite">Loading analytics…</section>
				) : loadError ? (
					<section className="analytics-state analytics-error page-width" role="alert">{loadError}</section>
				) : (
					<div className="analytics-content page-width">
						<div className="analytics-summary-grid">
							{summaryCards.map((card) => <article className="analytics-summary-card" key={card.label}><span>{card.label}</span><strong>{card.value}</strong><small>{card.detail}</small></article>)}
						</div>

						<div className="analytics-primary-grid">
							<section className="analytics-panel" aria-labelledby="sales-chart-title">
								<div className="analytics-panel-heading"><div><h2 id="sales-chart-title">Sales Analytics</h2><p>Recognized revenue over time</p></div><div className="analytics-period-control" role="group" aria-label="Sales chart period">{['daily', 'weekly', 'monthly'].map((option) => <button className={period === option ? 'is-active' : ''} type="button" aria-pressed={period === option} key={option} onClick={() => setPeriod(option)}>{option}</button>)}</div></div>
								{salesSeries.length ? (
									<div className="sales-chart" role="img" aria-label={`${period} sales bar chart`}>
										{salesSeries.map((point) => <div className="sales-chart-column" key={point.key} title={`${point.label}: ${formatCurrency(point.amount)}`}><strong>{formatCurrency(point.amount)}</strong><div className="sales-bar-track"><span style={{ height: `${Math.max(5, point.amount / maximumSales * 100)}%` }} /></div><small>{point.label}</small></div>)}
									</div>
								) : <p className="analytics-empty-chart">No recognized sales for this date range.</p>}
							</section>

							<section className="analytics-panel" aria-labelledby="status-chart-title">
								<div className="analytics-panel-heading"><div><h2 id="status-chart-title">Order Status</h2><p>Current filtered order distribution</p></div></div>
								{filteredOrders.length ? <div className="status-distribution">{statusDistribution.map((item) => <div className="status-distribution-row" key={item.status}><span>{item.status}</span><div><i style={{ width: `${item.count / maximumStatusCount * 100}%` }} /></div><strong>{item.count}</strong></div>)}</div> : <p className="analytics-empty-chart">No orders match the selected filters.</p>}
							</section>
						</div>

						<div className="analytics-secondary-grid">
							<section className="analytics-panel" aria-labelledby="top-products-title"><div className="analytics-panel-heading"><div><h2 id="top-products-title">Top Selling Products</h2><p>By units in recognized sales</p></div></div>{topProducts.length ? <ol className="analytics-ranking-list">{topProducts.map((item) => <li key={item.name}><span>{item.name}</span><strong>{item.quantity} units</strong></li>)}</ol> : <p className="analytics-empty-chart">No recognized product sales in this date range.</p>}</section>
							<section className="analytics-panel" aria-labelledby="low-stock-title"><div className="analytics-panel-heading"><div><h2 id="low-stock-title">Low Stock Products</h2><p>Based on current catalogue stock indicators</p></div></div>{lowStockProducts.length ? <ul className="analytics-low-stock-list">{lowStockProducts.map((item) => <li key={item.name}><span>{item.name}</span><strong>{item.availability || `${item.stockQuantity} in stock`}</strong></li>)}</ul> : <p className="analytics-empty-chart">No low-stock products in the current catalogue.</p>}</section>
						</div>

						<section className="analytics-panel recent-orders-panel" aria-labelledby="recent-orders-title">
							<div className="analytics-panel-heading"><div><h2 id="recent-orders-title">Recent Orders</h2><p>Newest matching orders first</p></div><span>{filteredOrders.length} orders</span></div>
							{filteredOrders.length ? <>
								<div className="analytics-table-wrap"><table className="analytics-orders-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>{visibleOrders.map((order) => <tr key={orderId(order)}><td>{orderId(order)}</td><td>{order.customerName || 'Name unavailable'}</td><td>{getOrderDate(order)?.toLocaleDateString() || 'Date unavailable'}</td><td>{formatCurrency(getAmount(order))}</td><td>{order.paymentMethod || 'Not specified'}</td><td><span className="analytics-status-text">{normalizeStatus(order.status)}</span></td></tr>)}</tbody></table></div>
								{pageCount > 1 && <div className="admin-pagination"><button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button type="button" disabled={page === pageCount} onClick={() => setPage(page + 1)}>Next</button></div>}
							</> : <p className="analytics-empty-chart">No orders found. Try changing the filters or date range.</p>}
						</section>
						<p className="analytics-revenue-note">Revenue includes successful payments and delivered Cash on Delivery orders. Failed and cancelled orders are excluded.</p>
					</div>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default AdminAnalytics
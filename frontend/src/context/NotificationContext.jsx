import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext.jsx'

const NotificationContext = createContext(null)
const NOTIFICATIONS_STORAGE_KEY = 'smart-grocery-notifications'
const ORDERS_STORAGE_KEY = 'smart-grocery-orders'
const ORDER_STATUS_SNAPSHOT_KEY = 'smart-grocery-order-status-snapshot'

const notificationCopy = {
	orderPlaced: (orderId) => ({ title: 'Order placed successfully', message: `Order ${orderId} has been placed.` }),
	pending: (orderId) => ({ title: 'Order pending', message: `Order ${orderId} is pending confirmation.` }),
	paymentSuccessful: (orderId) => ({ title: 'Payment successful', message: `Payment for order ${orderId} was successful.` }),
	confirmed: (orderId) => ({ title: 'Order confirmed', message: `Order ${orderId} has been confirmed.` }),
	packed: (orderId) => ({ title: 'Order packed', message: `Order ${orderId} has been packed.` }),
	outForDelivery: (orderId) => ({ title: 'Out for delivery', message: `Order ${orderId} is on its way.` }),
	delivered: (orderId) => ({ title: 'Order delivered', message: `Order ${orderId} has been delivered.` }),
	cancelled: (orderId) => ({ title: 'Order cancelled', message: `Order ${orderId} has been cancelled.` }),
}

function readStoredNotifications() {
	try {
		const notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_STORAGE_KEY) || '[]')
		return Array.isArray(notifications) ? notifications.filter((item) => item && item.id && item.userEmail) : []
	} catch {
		return []
	}
}

function readOrderStates() {
	try {
		const orders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
		return Array.isArray(orders)
			? new Map(orders.filter((order) => order?.orderId).map((order) => [order.orderId, {
				status: order.status || 'Order Placed',
				paymentStatus: order.paymentStatus || '',
			}]))
			: new Map()
	} catch {
		return new Map()
	}
}

function readStatusSnapshot() {
	try {
		const snapshot = JSON.parse(localStorage.getItem(ORDER_STATUS_SNAPSHOT_KEY) || 'null')
		if (snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)) return new Map(Object.entries(snapshot))
	} catch {
		return readOrderStates()
	}
	return readOrderStates()
}

function isPaymentSuccessful(status) {
	return ['paid', 'payment successful', 'succeeded', 'successful'].includes(String(status || '').toLowerCase())
}

function getStatusType(status) {
	const normalizedStatus = String(status || '').toLowerCase().replace(/\s+/g, ' ').trim()
	if (normalizedStatus === 'pending') return 'pending'
	if (normalizedStatus === 'order confirmed' || normalizedStatus === 'confirmed') return 'confirmed'
	if (normalizedStatus === 'order packed' || normalizedStatus === 'packed' || normalizedStatus === 'preparing' || normalizedStatus === 'preparing / packed') return 'packed'
	if (normalizedStatus === 'out for delivery') return 'outForDelivery'
	if (normalizedStatus === 'delivered') return 'delivered'
	if (normalizedStatus === 'cancelled' || normalizedStatus === 'canceled') return 'cancelled'
	return null
}

function NotificationProvider({ children }) {
	const { currentUser } = useAuth()
	const [storedNotifications, setStoredNotifications] = useState(readStoredNotifications)
	const statusSnapshot = useRef(readStatusSnapshot())

	useEffect(() => {
		localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(storedNotifications))
	}, [storedNotifications])

	function addNotification(type, order) {
		if (!order?.orderId || !order.customerEmail) return
		const copy = notificationCopy[type]?.(order.orderId)
		if (!copy) return

		const id = `${order.orderId}:${type}`
		const notification = {
			id,
			orderId: order.orderId,
			userEmail: order.customerEmail.toLowerCase(),
			title: copy.title,
			message: copy.message,
			createdAt: new Date().toISOString(),
			read: false,
		}
		setStoredNotifications((current) => current.some((item) => item.id === id) ? current : [notification, ...current])
	}

	function notifyOrderPlaced(order) {
		addNotification('orderPlaced', order)
		if (['paid', 'payment successful', 'succeeded'].includes(String(order.paymentStatus || '').toLowerCase())) {
			addNotification('paymentSuccessful', order)
		}
	}

	function syncChangedOrderStatuses() {
		let orders = []
		try {
			const savedOrders = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]')
			if (Array.isArray(savedOrders)) orders = savedOrders
		} catch {
			return
		}

		const nextSnapshot = new Map()
		for (const order of orders) {
			if (!order?.orderId) continue
			const status = order.status || 'Order Placed'
			const paymentStatus = order.paymentStatus || ''
			nextSnapshot.set(order.orderId, { status, paymentStatus })
			const previousState = statusSnapshot.current.get(order.orderId)
			if (previousState && previousState.status !== status) {
				const notificationType = getStatusType(status)
				if (notificationType) addNotification(notificationType, order)
			}
			if (previousState && !isPaymentSuccessful(previousState.paymentStatus) && isPaymentSuccessful(paymentStatus)) {
				addNotification('paymentSuccessful', order)
			}
		}
		statusSnapshot.current = nextSnapshot
		localStorage.setItem(ORDER_STATUS_SNAPSHOT_KEY, JSON.stringify(Object.fromEntries(nextSnapshot)))
	}

	useEffect(() => {
		const handleStorage = (event) => {
			if (event.key === ORDERS_STORAGE_KEY) syncChangedOrderStatuses()
			if (event.key === NOTIFICATIONS_STORAGE_KEY && event.newValue) {
				try {
					const updatedNotifications = JSON.parse(event.newValue)
					if (Array.isArray(updatedNotifications)) setStoredNotifications(updatedNotifications)
				} catch {
					return
				}
			}
		}
		window.addEventListener('storage', handleStorage)
		window.addEventListener('focus', syncChangedOrderStatuses)
		window.addEventListener('smart-grocery-orders-updated', syncChangedOrderStatuses)
		syncChangedOrderStatuses()
		return () => {
			window.removeEventListener('storage', handleStorage)
			window.removeEventListener('focus', syncChangedOrderStatuses)
			window.removeEventListener('smart-grocery-orders-updated', syncChangedOrderStatuses)
		}
	}, [])

	const notifications = useMemo(() => storedNotifications
		.filter((item) => item.userEmail === currentUser?.email?.toLowerCase())
		.sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()), [storedNotifications, currentUser?.email])
	const unreadCount = notifications.filter((item) => !item.read).length

	function markAsRead(notificationId) {
		setStoredNotifications((current) => current.map((item) => item.id === notificationId ? { ...item, read: true } : item))
	}

	function markAllAsRead() {
		setStoredNotifications((current) => current.map((item) => item.userEmail === currentUser?.email?.toLowerCase() ? { ...item, read: true } : item))
	}

	function clearNotifications() {
		setStoredNotifications((current) => current.filter((item) => item.userEmail !== currentUser?.email?.toLowerCase()))
	}

	return (
		<NotificationContext.Provider value={{ notifications, unreadCount, addNotification, notifyOrderPlaced, markAsRead, markAllAsRead, clearNotifications }}>
			{children}
		</NotificationContext.Provider>
	)
}

export function useNotifications() {
	const context = useContext(NotificationContext)
	if (!context) throw new Error('useNotifications must be used within a NotificationProvider')
	return context
}

export default NotificationProvider
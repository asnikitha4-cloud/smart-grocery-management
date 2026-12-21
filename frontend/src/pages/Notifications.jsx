import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import NotificationItem from '../components/NotificationItem.jsx'
import { useNotifications } from '../context/NotificationContext.jsx'

function Notifications() {
	const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotifications } = useNotifications()

	return (
		<div className="notifications-page-shell">
			<Navbar />
			<main className="notifications-main">
				<section className="notifications-heading page-width">
					<p className="section-kicker"><span /> Updates on your orders</p>
					<div className="notifications-heading-row">
						<div>
							<h1>Notifications</h1>
							<p>Order and payment updates for your account.</p>
						</div>
						{notifications.length > 0 && <div className="notification-page-actions">
							{unreadCount > 0 && <button type="button" onClick={markAllAsRead}>Mark all as read</button>}
							<button className="clear-notifications-button" type="button" onClick={clearNotifications}>Clear all</button>
						</div>}
					</div>
				</section>

				{notifications.length === 0 ? (
					<section className="empty-notifications page-width" aria-labelledby="empty-notifications-title">
						<div className="empty-orders-mark" aria-hidden="true">✓</div>
						<h2 id="empty-notifications-title">You’re all caught up.</h2>
						<p>New order updates will appear here.</p>
					</section>
				) : (
					<section className="notifications-list page-width" aria-label="All notifications">
						{notifications.map((notification) => (
							<NotificationItem key={notification.id} notification={notification} onRead={markAsRead} />
						))}
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default Notifications
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNotifications } from '../context/NotificationContext.jsx'
import NotificationItem from './NotificationItem.jsx'

function NotificationCenter() {
	const [isOpen, setIsOpen] = useState(false)
	const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
	const recentNotifications = notifications.slice(0, 5)

	return (
		<div className="notification-center">
			<button
				className="notification-bell"
				type="button"
				aria-label={`Notifications, ${unreadCount} unread`}
				aria-expanded={isOpen}
				onClick={() => setIsOpen((open) => !open)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
					<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
				{unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
			</button>

			{isOpen && (
				<section className="notification-dropdown" aria-label="Recent notifications">
					<div className="notification-dropdown-header">
						<div><strong>Notifications</strong><span>{unreadCount} unread</span></div>
						{unreadCount > 0 && <button type="button" onClick={markAllAsRead}>Mark all read</button>}
					</div>
					{recentNotifications.length ? (
						<div className="notification-dropdown-list">
							{recentNotifications.map((notification) => (
								<NotificationItem key={notification.id} notification={notification} onRead={markAsRead} compact />
							))}
						</div>
					) : <p className="notification-empty">You’re all caught up.</p>}
					<Link className="notification-view-all" to="/notifications" onClick={() => setIsOpen(false)}>View all notifications <span aria-hidden="true">↗</span></Link>
				</section>
			)}
		</div>
	)
}

export default NotificationCenter
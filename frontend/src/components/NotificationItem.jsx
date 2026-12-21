import { Link } from 'react-router-dom'

function formatNotificationDate(value) {
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleString()
}

function NotificationItem({ notification, onRead, compact = false }) {
	return (
		<article className={`notification-item${notification.read ? '' : ' is-unread'}${compact ? ' is-compact' : ''}`}>
			<Link
				className="notification-item-link"
				to={`/track-order/${encodeURIComponent(notification.orderId)}`}
				onClick={() => onRead(notification.id)}
			>
				<span className="notification-unread-dot" aria-hidden="true" />
				<span className="notification-copy">
					<strong>{notification.title}</strong>
					<span>{notification.message}</span>
					<time dateTime={notification.createdAt}>{formatNotificationDate(notification.createdAt)}</time>
				</span>
			</Link>
			{!notification.read && <button className="notification-mark-read" type="button" onClick={() => onRead(notification.id)}>Mark as read</button>}
		</article>
	)
}

export default NotificationItem
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import NotificationCenter from './NotificationCenter.jsx'

function Navbar() {
	const [menuOpen, setMenuOpen] = useState(false)
	const { itemCount, wishlistCount } = useCart()
	const { currentUser } = useAuth()
	const hasAdminAccess = ['admin', 'staff'].includes(String(currentUser?.role || '').toLowerCase())

	function closeMenu() {
		setMenuOpen(false)
	}

	return (
		<header className="site-header">
			<nav className="navbar page-width" aria-label="Main navigation">
				<Link className="brand" to="/" onClick={closeMenu} aria-label="Fresh Cart home">
					<img src="/logo.svg" alt="" />
					<span>fresh<span className="brand-accent">cart</span></span>
				</Link>

				<button
					className="menu-toggle"
					type="button"
					aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
					aria-expanded={menuOpen}
					onClick={() => setMenuOpen((open) => !open)}
				>
					<span /><span />
				</button>

				<div className={`nav-content${menuOpen ? ' is-open' : ''}`}>
					<div className="nav-links">
						<Link to="/" onClick={closeMenu}>Home</Link>
						<Link to="/products" onClick={closeMenu}>Products</Link>
						<Link to="/orders" onClick={closeMenu}>My Orders</Link>
						{hasAdminAccess && <Link to="/admin/orders" onClick={closeMenu}>Admin Orders</Link>}
						{hasAdminAccess && <Link to="/admin/analytics" onClick={closeMenu}>Analytics</Link>}
						<Link to="/#categories" onClick={closeMenu}>Categories</Link>
						<Link className="wishlist-nav-link" to="/wishlist" onClick={closeMenu}>
							Wishlist <span>{wishlistCount}</span>
						</Link>
					</div>
					<div className="nav-actions">
						<NotificationCenter />
						<Link className="login-link" to="/login" onClick={closeMenu}>Login</Link>
						<Link className="register-link" to="/register" onClick={closeMenu}>Register</Link>
						<Link className="cart-link" to="/cart" onClick={closeMenu} aria-label={`Cart, ${itemCount} items`}>
							<svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
								<path d="M3 4h2l2.2 10.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 8H6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
								<circle cx="10" cy="20" r="1.3" fill="currentColor" /><circle cx="18" cy="20" r="1.3" fill="currentColor" />
							</svg>
							<span className="cart-count">{itemCount}</span>
						</Link>
					</div>
				</div>
			</nav>
		</header>
	)
}

export default Navbar

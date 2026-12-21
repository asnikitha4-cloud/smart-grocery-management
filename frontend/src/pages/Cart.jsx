import { Link } from 'react-router-dom'
import CartItem from '../components/CartItem.jsx'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useCart } from '../context/CartContext.jsx'

function Cart() {
	const { items, itemCount, subtotal, increaseQuantity, decreaseQuantity, removeFromCart } = useCart()

	return (
		<div className="cart-page-shell">
			<Navbar />
			<main className="cart-main">
				<div className="cart-page-heading page-width">
					<p className="section-kicker"><span /> Your good-food picks</p>
					<h1>Your Cart</h1>
					<p>Everything you need, gathered in one place.</p>
				</div>

				{items.length === 0 ? (
					<section className="empty-cart page-width" aria-labelledby="empty-cart-title">
						<div className="empty-cart-icon" aria-hidden="true">＋</div>
						<h2 id="empty-cart-title">Your cart is waiting for something fresh.</h2>
						<p>Browse the aisles and add your everyday favorites.</p>
						<Link className="button button-primary" to="/products">Continue Shopping <span aria-hidden="true">↗</span></Link>
					</section>
				) : (
					<div className="cart-layout page-width">
						<section className="cart-list" aria-label="Items in your cart">
							<div className="cart-list-heading">
								<h2>Basket items</h2>
								<span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
							</div>
							{items.map((item) => (
								<CartItem
									key={item.name}
									item={item}
									onIncrease={() => increaseQuantity(item.name)}
									onDecrease={() => decreaseQuantity(item.name)}
									onRemove={() => removeFromCart(item.name)}
								/>
							))}
							<Link className="continue-shopping-link" to="/products">← Continue shopping</Link>
						</section>

						<aside className="cart-summary" aria-labelledby="cart-summary-title">
							<p className="section-kicker">The little details</p>
							<h2 id="cart-summary-title">Order summary</h2>
							<div className="summary-line"><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div>
							<div className="summary-line"><span>Delivery</span><span className="summary-muted">Calculated at checkout</span></div>
							<div className="summary-total"><span>Total</span><strong>${subtotal.toFixed(2)}</strong></div>
							<Link className="checkout-button" to="/checkout">Proceed to Checkout <span aria-hidden="true">↗</span></Link>
							<p className="summary-note">Taxes and delivery are calculated when checkout is available.</p>
						</aside>
					</div>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default Cart

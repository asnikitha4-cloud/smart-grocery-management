import { Link } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'

function Wishlist() {
	const { wishlistItems, removeFromWishlist, moveToCart } = useCart()

	return (
		<div className="wishlist-page-shell">
			<Navbar />
			<main className="wishlist-main">
				<section className="wishlist-heading page-width" aria-labelledby="wishlist-title">
					<p className="section-kicker"><span /> Your saved favorites</p>
					<div className="wishlist-heading-row">
						<div>
							<h1 id="wishlist-title">Your Wishlist</h1>
							<p>Keep the good things close for your next grocery run.</p>
						</div>
						<span className="wishlist-total">{wishlistItems.length} {wishlistItems.length === 1 ? 'favorite' : 'favorites'}</span>
					</div>
				</section>

				{wishlistItems.length === 0 ? (
					<section className="empty-wishlist page-width" aria-labelledby="empty-wishlist-title">
						<div className="empty-wishlist-heart" aria-hidden="true">♡</div>
						<h2 id="empty-wishlist-title">No favorites saved yet.</h2>
						<p>Tap the heart on a product to keep it here for later.</p>
						<Link className="button button-primary" to="/products">Continue Shopping <span aria-hidden="true">↗</span></Link>
					</section>
				) : (
					<section className="wishlist-products page-width" aria-label="Saved products">
						<div className="product-grid product-page-grid wishlist-grid">
							{wishlistItems.map((product) => (
								<ProductCard
									key={product.name}
									product={product}
									isWishlisted
									onToggleWishlist={() => removeFromWishlist(product.name)}
									onAdd={() => moveToCart(product)}
									actionLabel="Move to Cart"
								/>
							))}
						</div>
						<Link className="continue-wishlist-shopping" to="/products">← Continue shopping</Link>
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default Wishlist

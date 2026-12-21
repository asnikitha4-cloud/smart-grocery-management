function ProductCard({ product, onAdd, onToggleWishlist, isWishlisted = false, actionLabel = 'Add' }) {
	return (
		<article className="product-card">
			<div className="product-image-wrap">
				<img
					className="product-image"
					src={`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=700&q=85`}
					alt={product.name}
					loading="lazy"
					onError={(event) => {
						if (event.currentTarget.dataset.fallback !== 'used') {
							event.currentTarget.dataset.fallback = 'used'
							event.currentTarget.src = '/images/product-placeholder.svg'
						}
					}}
				/>
				<span className="product-badge">{product.badge}</span>
				{onToggleWishlist && (
					<button
						className={`wishlist-toggle${isWishlisted ? ' is-saved' : ''}`}
						type="button"
						aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
						aria-pressed={isWishlisted}
						onClick={onToggleWishlist}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.6 1.2-1.2a5.4 5.4 0 0 0 0-7.6Z" />
						</svg>
					</button>
				)}
			</div>
			<div className="product-info">
				<p className="product-category">{product.category}</p>
				<h3>{product.name}</h3>
				{product.availability && (
					<p className={`product-availability${product.availabilityType === 'low' ? ' is-low' : ''}`}>
						<span aria-hidden="true" /> {product.availability}
					</p>
				)}
				<div className="product-bottom">
					<p className="product-price">${product.price.toFixed(2)} <span>/ {product.unit}</span></p>
					<button className="add-button" type="button" onClick={onAdd} aria-label={actionLabel === 'Add' ? `Add ${product.name} to cart` : `${actionLabel}: ${product.name}`}>
						<span aria-hidden="true">{actionLabel === 'Add' ? '+' : '↗'}</span> {actionLabel}
					</button>
				</div>
			</div>
		</article>
	)
}

export default ProductCard

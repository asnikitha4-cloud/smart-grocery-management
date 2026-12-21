function CartItem({ item, onIncrease, onDecrease, onRemove }) {
	const itemTotal = item.price * item.quantity

	return (
		<article className="cart-item">
			<img
				className="cart-item-image"
				src={`https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=240&q=80`}
				alt={item.name}
				loading="lazy"
				onError={(event) => {
					if (event.currentTarget.dataset.fallback !== 'used') {
						event.currentTarget.dataset.fallback = 'used'
						event.currentTarget.src = '/images/product-placeholder.svg'
					}
				}}
			/>
			<div className="cart-item-details">
				<p className="product-category">{item.category}</p>
				<h2>{item.name}</h2>
				<p className="cart-unit-price">${item.price.toFixed(2)} / {item.unit}</p>
			</div>
			<div className="cart-item-actions">
				<strong className="cart-item-total">${itemTotal.toFixed(2)}</strong>
				<div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
					<button type="button" onClick={onDecrease} disabled={item.quantity <= 1} aria-label={`Decrease ${item.name} quantity`}>−</button>
					<output aria-live="polite">{item.quantity}</output>
					<button type="button" onClick={onIncrease} aria-label={`Increase ${item.name} quantity`}>+</button>
				</div>
				<button className="remove-cart-item" type="button" onClick={onRemove}>Remove</button>
			</div>
		</article>
	)
}

export default CartItem

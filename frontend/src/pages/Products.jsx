import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'

export const products = [
	{ name: 'Crisp Red Apple', category: 'Fruit', price: 1.29, unit: 'each', availability: 'In stock', image: 'photo-1560806887-1e4cd0b6cbd6', badge: 'Farm fresh' },
	{ name: 'Golden Banana', category: 'Fruit', price: 0.69, unit: 'each', availability: 'In stock', image: 'photo-1571771894821-ce9b6c11b08e', badge: 'Naturally sweet' },
	{ name: 'Juicy Orange', category: 'Fruit', price: 0.99, unit: 'each', availability: 'In stock', image: 'photo-1547514701-42782101795e', badge: 'Citrus favorite' },
	{ name: 'Vine-Ripe Tomato', category: 'Vegetable', price: 2.49, unit: '1 lb', availability: 'In stock', image: 'photo-1546094096-0df4bcaaa337', badge: 'Picked today' },
	{ name: 'Golden Potatoes', category: 'Vegetable', price: 3.25, unit: '2 lb bag', availability: 'In stock', image: 'photo-1518977676601-b53f82aba655', badge: 'Kitchen staple' },
	{ name: 'Sweet Yellow Onion', category: 'Vegetable', price: 1.79, unit: '1 lb', availability: 'In stock', image: 'photo-1587049352851-8d4e89133924', badge: 'Everyday essential' },
	{ name: 'Farm Fresh Milk', category: 'Dairy', price: 3.79, unit: 'half gallon', availability: 'In stock', image: 'photo-1563636619-e9143da7973b', badge: 'Chilled fresh' },
	{ name: 'Country White Bread', category: 'Bakery', price: 3.5, unit: 'one loaf', availability: 'In stock', image: 'photo-1509440159596-0249088772ff', badge: 'Baked this morning' },
	{ name: 'Free-Range Eggs', category: 'Dairy', price: 4.99, unit: 'dozen', availability: 'Only 4 left', availabilityType: 'low', image: 'photo-1518569656558-1f25e69d93d7', badge: 'Free range' },
	{ name: 'Long-Grain Rice', category: 'Pantry', price: 5.25, unit: '2 lb bag', availability: 'In stock', image: 'photo-1586201375761-83865001e31c', badge: 'Pantry favorite' },
]

function Products() {
	const { addToCart, wishlistItems, toggleWishlist } = useCart()

	return (
		<div className="products-page-shell">
			<Navbar />
			<main className="products-page">
				<section className="products-intro page-width" aria-labelledby="products-title">
					<p className="section-kicker"><span /> Picked fresh for you</p>
					<div className="products-intro-row">
						<div>
							<h1 id="products-title">Fresh Groceries</h1>
							<p>Shop fresh and quality groceries at affordable prices.</p>
						</div>
						<div className="products-count"><strong>{products.length}</strong><span>fresh essentials</span></div>
					</div>
				</section>
				<section className="products-catalog page-width" aria-label="Grocery products">
					<div className="catalog-heading">
						<h2>Everyday favorites</h2>
						<p>Good food for your everyday table.</p>
					</div>
					<div className="product-grid product-page-grid">
						{products.map((product) => (
							<ProductCard
								key={product.name}
								product={product}
								onAdd={() => addToCart(product)}
								isWishlisted={wishlistItems.some((item) => item.name === product.name)}
								onToggleWishlist={() => toggleWishlist(product)}
							/>
						))}
					</div>
				</section>
			</main>
			<Footer />
		</div>
	)
}

export default Products

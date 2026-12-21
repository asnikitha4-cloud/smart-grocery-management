import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import CategoryCard from '../components/CategoryCard.jsx'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'

const categories = [
	{
		name: 'Fruits',
		detail: 'Nature’s sweet picks',
		image: 'photo-1610832958506-aa56368176cf',
		color: 'peach',
	},
	{
		name: 'Vegetables',
		detail: 'Goodness from the farm',
		image: 'photo-1540420773420-3366772f4999',
		color: 'sage',
	},
	{
		name: 'Dairy Products',
		detail: 'Fresh every morning',
		image: 'photo-1550583724-b2692b85b150',
		color: 'butter',
	},
	{
		name: 'Bakery',
		detail: 'Warm from the oven',
		image: 'photo-1509440159596-0249088772ff',
		color: 'rose',
	},
	{
		name: 'Snacks',
		detail: 'Little happy bites',
		image: 'photo-1599490659213-e2b9527bd087',
		color: 'lavender',
	},
	{
		name: 'Beverages',
		detail: 'A refreshing moment',
		image: 'photo-1544145945-f90425340c7e',
		color: 'sky',
	},
]

const products = [
	{
		name: 'Creamy Hass Avocado',
		category: 'Fresh produce',
		price: 2.49,
		unit: 'each',
		image: 'photo-1523049673857-eb18f1d7b578',
		badge: 'Ripe & ready',
	},
	{
		name: 'Sweet Strawberries',
		category: 'Fresh produce',
		price: 4.25,
		unit: '1 lb box',
		image: 'photo-1464965911861-746a04b4bca6',
		badge: 'Local favorite',
	},
	{
		name: 'Farm Fresh Milk',
		category: 'Dairy',
		price: 3.79,
		unit: 'half gallon',
		image: 'photo-1563636619-e9143da7973b',
		badge: 'Pasture raised',
	},
	{
		name: 'Country Sourdough',
		category: 'Bakery',
		price: 5.5,
		unit: 'one loaf',
		image: 'photo-1585478259715-876acc5be8eb',
		badge: 'Baked this morning',
	},
]

function Home() {
	const { addToCart } = useCart()
	const location = useLocation()

	useEffect(() => {
		if (location.hash) {
			document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
		}
	}, [location.hash])

	return (
		<div className="site-shell" id="home">
			<div className="announcement-bar">
				<p>Good food, closer to home.</p>
				<span>Free delivery on orders over $50</span>
			</div>
			<Navbar />

			<main>
				<section className="hero-section">
					<div className="hero-copy">
						<p className="section-kicker"><span /> A fresher kind of grocery run</p>
						<h1>Fresh Groceries Delivered to Your <em>Doorstep</em></h1>
						<p className="hero-description">
							Thoughtfully sourced produce, pantry staples, and everyday favorites, brought right to you.
						</p>
						<a className="button button-primary" href="#products">
							Shop Now <span aria-hidden="true">↗</span>
						</a>
						<div className="hero-note">
							<div className="avatar-stack" aria-hidden="true"><i>J</i><i>M</i><i>A</i></div>
							<p><strong>Good food, good mood.</strong><br />Loved by your neighborhood</p>
						</div>
					</div>
					<div className="hero-visual">
						<img
							src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=85"
							alt="A colorful selection of fresh vegetables at a market"
						/>
						<div className="hero-image-caption"><span>Picked with care</span><strong>Fresh from the market</strong></div>
						<div className="delivery-stamp"><span>Delivered</span><strong>with a<br />little love</strong><i aria-hidden="true">✳</i></div>
					</div>
				</section>

				<section className="section categories-section" id="categories">
					<div className="section-heading">
						<div>
							<p className="section-kicker">A little something for everyone</p>
							<h2>Shop by category</h2>
						</div>
						<a className="text-link" href="#products">Explore all <span aria-hidden="true">↗</span></a>
					</div>
					<div className="category-grid">
						{categories.map((category) => <CategoryCard key={category.name} category={category} />)}
					</div>
				</section>

				<section className="section products-section" id="products">
					<div className="section-heading">
						<div>
							<p className="section-kicker">A few things we love</p>
							<h2>Fresh picks this week</h2>
						</div>
						<a className="text-link" href="#categories">See all products <span aria-hidden="true">↗</span></a>
					</div>
					<div className="product-grid">
						{products.map((product) => (
							<ProductCard key={product.name} product={product} onAdd={() => addToCart(product)} />
						))}
					</div>
				</section>

				<section className="promo-section" aria-labelledby="promo-title">
					<div className="promo-copy">
						<p className="promo-kicker">A little welcome treat</p>
						<h2 id="promo-title">Your first basket<br />is on <em>us.</em></h2>
						<p>Take $10 off your first order of $50 or more. Fresh starts taste better.</p>
						<a href="#products" className="button button-light">Shop the offer <span aria-hidden="true">↗</span></a>
					</div>
					<div className="promo-art" aria-hidden="true">
						<img src="https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=850&q=85" alt="" />
						<span>FRESH<br />FEELS<br />GOOD</span>
					</div>
				</section>
			</main>

			<Footer />
		</div>
	)
}

export default Home

function CategoryCard({ category }) {
	return (
		<a className={`category-card category-${category.color}`} href="#products">
			<div className="category-image">
				<img
					src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=480&q=80`}
					alt=""
					loading="lazy"
				/>
			</div>
			<div className="category-copy">
				<h3>{category.name}</h3>
				<p>{category.detail}</p>
			</div>
			<span className="category-arrow" aria-hidden="true">↗</span>
		</a>
	)
}

export default CategoryCard

import { Link } from 'react-router-dom'

const footerLinks = [
	{ label: 'Shop all', href: '#products' },
	{ label: 'Our categories', href: '#categories' },
	{ label: 'Delivery information', href: '#delivery' },
	{ label: 'Contact us', href: 'mailto:hello@freshcart.example' },
]

function Footer() {
	return (
		<footer className="site-footer">
			<div className="footer-main page-width">
				<div className="footer-brand-block">
					<Link className="brand footer-brand" to="/">
						<img src="/logo.svg" alt="" />
						<span>fresh<span className="brand-accent">cart</span></span>
					</Link>
					<p>Good food, thoughtfully picked, delivered with care.</p>
				</div>
				<div className="footer-links-block">
					<h2>Useful links</h2>
					<ul>{footerLinks.map((link) => (
						<li key={link.label}>
							{link.href.startsWith('mailto:')
								? <a href={link.href}>{link.label}</a>
								: <Link to={link.href.startsWith('#') ? `/${link.href}` : link.href}>{link.label}</Link>}
						</li>
					))}</ul>
				</div>
				<div className="footer-contact-block">
					<h2>Say hello</h2>
					<a href="mailto:hello@freshcart.example">hello@freshcart.example</a>
					<a href="tel:+18005550142">+1 (800) 555-0142</a>
					<p>Monday–Saturday, 8am–6pm</p>
				</div>
				<div className="footer-newsletter">
					<p className="section-kicker">The good stuff, occasionally</p>
					<h2>A little freshness in your inbox.</h2>
					<a href="mailto:hello@freshcart.example?subject=Fresh%20Cart%20updates" className="newsletter-link">Get in touch <span aria-hidden="true">↗</span></a>
				</div>
			</div>
			<div className="footer-bottom page-width">
				<p>© 2026 Fresh Cart. Made for everyday good.</p>
				<a href="#privacy">Privacy & terms</a>
			</div>
		</footer>
	)
}

export default Footer

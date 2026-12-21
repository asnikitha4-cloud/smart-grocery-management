import { Link, useLocation } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'

function PaymentFailed() {
	const { state } = useLocation()
	const paymentMethod = state?.paymentMethod || 'Online Payment'
	const totalAmount = Number(state?.totalAmount)
	const checkoutState = { paymentMethodCode: state?.paymentMethodCode }

	return (
		<div className="payment-result-shell">
			<Navbar />
			<main className="payment-result-main">
				<section className="payment-failed-panel page-width" aria-labelledby="payment-failed-title">
					<div className="payment-result-mark failed-mark" aria-hidden="true">!</div>
					<p className="section-kicker">Payment gateway not connected</p>
					<h1 id="payment-failed-title">We couldn’t complete the payment.</h1>
					<p className="payment-result-intro">This is a simulated failure because online payments are not connected in this demo. No payment was made and your cart is still saved.</p>
					<div className="failed-payment-details">
						<div><span>Selected method</span><strong>{paymentMethod}</strong></div>
						{Number.isFinite(totalAmount) && <div><span>Order amount</span><strong>${totalAmount.toFixed(2)}</strong></div>}
					</div>
					<div className="payment-result-actions">
						<Link className="button button-primary" to="/checkout" state={checkoutState}>Retry Payment <span aria-hidden="true">↗</span></Link>
						<Link className="button button-outline" to="/checkout" state={checkoutState}>Back to Checkout</Link>
					</div>
					<p className="payment-failed-note">You can choose Cash on Delivery at checkout. Do not enter real card or banking details here.</p>
				</section>
			</main>
			<Footer />
		</div>
	)
}

export default PaymentFailed
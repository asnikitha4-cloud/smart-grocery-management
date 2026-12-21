import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import PaymentDetails from '../components/PaymentDetails.jsx'
import PaymentMethodSelector from '../components/PaymentMethodSelector.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useNotifications } from '../context/NotificationContext.jsx'

const DELIVERY_FEE = 4.99

function getTodayDate() {
	const today = new Date()
	today.setMinutes(today.getMinutes() - today.getTimezoneOffset())
	return today.toISOString().slice(0, 10)
}

const initialForm = {
	customerName: '',
	phone: '',
	houseNumber: '',
	streetAddress: '',
	city: '',
	state: '',
	pinCode: '',
	deliveryInstructions: '',
	deliveryDate: '',
	paymentMethod: 'cod',
	upiId: '',
	cardholderName: '',
	bankName: '',
}

const paymentMethodLabels = {
	upi: 'UPI Payment',
	'debit-card': 'Debit Card',
	'credit-card': 'Credit Card',
	'net-banking': 'Net Banking',
	cod: 'Cash on Delivery',
}

function Checkout() {
	const { items, subtotal, clearCart } = useCart()
	const { currentUser } = useAuth()
	const { notifyOrderPlaced } = useNotifications()
	const location = useLocation()
	const navigate = useNavigate()
	const submissionLock = useRef(false)
	const [form, setForm] = useState(() => ({
		...initialForm,
		paymentMethod: location.state?.paymentMethodCode || initialForm.paymentMethod,
	}))
	const [errors, setErrors] = useState({})
	const [message, setMessage] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)
	const deliveryCharge = subtotal >= 50 ? 0 : DELIVERY_FEE
	const total = subtotal + deliveryCharge

	function updateField(event) {
		const { name, value } = event.target
		setForm((current) => ({ ...current, [name]: value }))
		setErrors((current) => name === 'paymentMethod'
			? { ...current, upiId: '', cardholderName: '', bankName: '' }
			: { ...current, [name]: '' })
		setMessage('')
	}

	function handleSubmit(event) {
		event.preventDefault()
		if (submissionLock.current) return
		if (!currentUser?.email) {
			setErrors({ session: 'Sign in with your email to place an order. Your cart will be kept.' })
			setMessage('Login is required before placing an order.')
			return
		}

		const nextErrors = {}
		const phoneDigits = form.phone.replace(/\D/g, '')

		if (form.customerName.trim().length < 2) nextErrors.customerName = 'Enter your full name.'
		if (phoneDigits.length < 10 || phoneDigits.length > 15) nextErrors.phone = 'Enter a phone number with 10 to 15 digits.'
		if (!form.houseNumber.trim()) nextErrors.houseNumber = 'Enter your house or door number.'
		if (form.streetAddress.trim().length < 3) nextErrors.streetAddress = 'Enter your street address.'
		if (!form.city.trim()) nextErrors.city = 'Enter your city.'
		if (!form.state.trim()) nextErrors.state = 'Enter your state.'
		if (!/^\d{6}$/.test(form.pinCode.trim())) nextErrors.pinCode = 'Enter a valid 6-digit PIN code.'
		if (!form.deliveryDate) nextErrors.deliveryDate = 'Choose a delivery date.'
		else if (form.deliveryDate < getTodayDate()) nextErrors.deliveryDate = 'Choose today or a future date.'
		if (form.paymentMethod === 'upi' && !/^[\w.-]+@[\w.-]+$/.test(form.upiId.trim())) {
			nextErrors.upiId = 'Enter a valid UPI ID, such as name@bank.'
		}
		if ((form.paymentMethod === 'debit-card' || form.paymentMethod === 'credit-card') && form.cardholderName.trim().length < 2) {
			nextErrors.cardholderName = 'Enter the name shown on the card.'
		}
		if (form.paymentMethod === 'net-banking' && !form.bankName) {
			nextErrors.bankName = 'Choose your bank.'
		}

		setErrors(nextErrors)
		if (Object.keys(nextErrors).length > 0) {
			setMessage('Please correct the highlighted fields before continuing.')
			return
		}

		submissionLock.current = true
		setIsSubmitting(true)

		if (form.paymentMethod !== 'cod') {
			navigate('/payment-failed', {
				state: {
					paymentMethod: paymentMethodLabels[form.paymentMethod],
					totalAmount: total,
						paymentMethodCode: form.paymentMethod,
				},
			})
			return
		}

		try {
			const savedOrders = JSON.parse(localStorage.getItem('smart-grocery-orders') || '[]')
			const existingOrders = Array.isArray(savedOrders) ? savedOrders : []
			let orderId
			do {
				const randomPart = globalThis.crypto?.randomUUID?.().slice(0, 8).toUpperCase()
					|| Math.random().toString(36).slice(2, 10).toUpperCase()
				orderId = `SG-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${randomPart}`
			} while (existingOrders.some((order) => order.orderId === orderId))

			const orderDate = new Date().toISOString()
			const order = {
				orderId,
				customerEmail: currentUser.email,
				customerName: form.customerName.trim(),
				phone: form.phone.trim(),
				deliveryAddress: {
					houseNumber: form.houseNumber.trim(),
					streetAddress: form.streetAddress.trim(),
					city: form.city.trim(),
					state: form.state.trim(),
					pinCode: form.pinCode.trim(),
				},
				deliveryInstructions: form.deliveryInstructions.trim(),
				deliveryDate: form.deliveryDate,
				items: items.map(({ name, category, price, unit, image, quantity }) => ({
					name,
					category,
					price,
					unit,
					image,
					quantity,
				})),
				subtotal,
				deliveryCharge,
				totalAmount: total,
				paymentMethod: paymentMethodLabels.cod,
				paymentStatus: 'Pay on delivery',
				orderDate,
				status: 'Order Placed',
			}

			localStorage.setItem('smart-grocery-orders', JSON.stringify([...existingOrders, order]))
			notifyOrderPlaced(order)
			window.dispatchEvent(new Event('smart-grocery-orders-updated'))
			clearCart()
			navigate(`/payment-success/${encodeURIComponent(orderId)}`)
		} catch {
			submissionLock.current = false
			setIsSubmitting(false)
			setMessage('We could not save this order in this browser. Please try again.')
		}
	}

	return (
		<div className="checkout-page-shell">
			<Navbar />
			<main className="checkout-main">
				<div className="checkout-heading page-width">
					<p className="section-kicker"><span /> Almost to your doorstep</p>
					<h1>Checkout</h1>
					<p>Choose where and when your fresh groceries arrive.</p>
				</div>

				{items.length === 0 ? (
					<section className="empty-checkout page-width" aria-labelledby="empty-checkout-title">
						<h2 id="empty-checkout-title">Your cart is empty.</h2>
						<p>Add a few fresh favorites before heading to checkout.</p>
						<Link className="button button-primary" to="/products">Continue Shopping <span aria-hidden="true">↗</span></Link>
					</section>
				) : (
					<form className="checkout-layout page-width" onSubmit={handleSubmit} noValidate>
						<div className="checkout-form-column">
							<section className="checkout-panel" aria-labelledby="delivery-address-title">
								<div className="checkout-panel-heading">
									<span className="checkout-step">01</span>
									<div><h2 id="delivery-address-title">Delivery address</h2><p>Where should we bring your order?</p></div>
								</div>

								<div className="checkout-fields">
									<div className="checkout-field checkout-field-wide">
										<label htmlFor="customer-name">Customer name</label>
										<input id="customer-name" name="customerName" type="text" autoComplete="name" value={form.customerName} onChange={updateField} aria-invalid={Boolean(errors.customerName)} aria-describedby={errors.customerName ? 'customer-name-error' : undefined} />
										{errors.customerName && <span className="checkout-field-error" id="customer-name-error">{errors.customerName}</span>}
									</div>
									<div className="checkout-field">
										<label htmlFor="customer-phone">Phone number</label>
										<input id="customer-phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={form.phone} onChange={updateField} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'customer-phone-error' : undefined} />
										{errors.phone && <span className="checkout-field-error" id="customer-phone-error">{errors.phone}</span>}
									</div>
									<div className="checkout-field">
										<label htmlFor="house-number">House / door number</label>
										<input id="house-number" name="houseNumber" type="text" autoComplete="address-line1" placeholder="e.g. 12B" value={form.houseNumber} onChange={updateField} aria-invalid={Boolean(errors.houseNumber)} aria-describedby={errors.houseNumber ? 'house-number-error' : undefined} />
										{errors.houseNumber && <span className="checkout-field-error" id="house-number-error">{errors.houseNumber}</span>}
									</div>
									<div className="checkout-field checkout-field-wide">
										<label htmlFor="street-address">Street address</label>
										<input id="street-address" name="streetAddress" type="text" autoComplete="address-line2" placeholder="Street name, apartment, landmark" value={form.streetAddress} onChange={updateField} aria-invalid={Boolean(errors.streetAddress)} aria-describedby={errors.streetAddress ? 'street-address-error' : undefined} />
										{errors.streetAddress && <span className="checkout-field-error" id="street-address-error">{errors.streetAddress}</span>}
									</div>
									<div className="checkout-field">
										<label htmlFor="city">City</label>
										<input id="city" name="city" type="text" autoComplete="address-level2" value={form.city} onChange={updateField} aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? 'city-error' : undefined} />
										{errors.city && <span className="checkout-field-error" id="city-error">{errors.city}</span>}
									</div>
									<div className="checkout-field">
										<label htmlFor="state">State</label>
										<input id="state" name="state" type="text" autoComplete="address-level1" value={form.state} onChange={updateField} aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? 'state-error' : undefined} />
										{errors.state && <span className="checkout-field-error" id="state-error">{errors.state}</span>}
									</div>
									<div className="checkout-field">
										<label htmlFor="pin-code">PIN code</label>
										<input id="pin-code" name="pinCode" type="text" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits" value={form.pinCode} onChange={updateField} aria-invalid={Boolean(errors.pinCode)} aria-describedby={errors.pinCode ? 'pin-code-error' : undefined} />
										{errors.pinCode && <span className="checkout-field-error" id="pin-code-error">{errors.pinCode}</span>}
									</div>
								</div>
							</section>

							<section className="checkout-panel" aria-labelledby="delivery-options-title">
								<div className="checkout-panel-heading">
									<span className="checkout-step">02</span>
									<div><h2 id="delivery-options-title">Delivery details</h2><p>Pick a day and share any helpful notes.</p></div>
								</div>
								<div className="checkout-fields">
									<div className="checkout-field">
										<label htmlFor="delivery-date">Delivery date</label>
										<input id="delivery-date" name="deliveryDate" type="date" min={getTodayDate()} value={form.deliveryDate} onChange={updateField} aria-invalid={Boolean(errors.deliveryDate)} aria-describedby={errors.deliveryDate ? 'delivery-date-error' : undefined} />
										{errors.deliveryDate && <span className="checkout-field-error" id="delivery-date-error">{errors.deliveryDate}</span>}
									</div>
									<div className="checkout-field checkout-field-wide">
										<label htmlFor="delivery-instructions">Delivery instructions <span>(optional)</span></label>
										<textarea id="delivery-instructions" name="deliveryInstructions" rows="3" placeholder="Gate code, leave-at-door notes, or other details" value={form.deliveryInstructions} onChange={updateField} />
									</div>
								</div>
							</section>

							<section className="checkout-panel" aria-labelledby="payment-method-title">
								<div className="checkout-panel-heading">
									<span className="checkout-step">03</span>
									<div><h2 id="payment-method-title">Payment method</h2><p>Choose how you would like to pay.</p></div>
								</div>
								<PaymentMethodSelector value={form.paymentMethod} onChange={updateField} />
								<PaymentDetails method={form.paymentMethod} values={form} onChange={updateField} errors={errors} />
								<p className="payment-security-note">
									Secure payment preparation: no card numbers, CVV, banking passwords, or secret keys are collected by this page. Razorpay hosted checkout can be connected in a future stage.
								</p>
							</section>
						</div>

						<aside className="checkout-summary" aria-labelledby="checkout-summary-title">
							<p className="section-kicker">A quick look</p>
							<h2 id="checkout-summary-title">Your order</h2>
							<div className="checkout-items">
								{items.map((item) => (
									<div className="checkout-item" key={item.name}>
										<img
											src={`https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=160&q=75`}
											alt=""
											loading="lazy"
											onError={(event) => {
												if (event.currentTarget.dataset.fallback !== 'used') {
													event.currentTarget.dataset.fallback = 'used'
													event.currentTarget.src = '/images/product-placeholder.svg'
												}
											}}
										/>
										<div><strong>{item.name}</strong><span>Qty {item.quantity} · ${item.price.toFixed(2)} each</span></div>
										<strong className="checkout-item-total">${(item.price * item.quantity).toFixed(2)}</strong>
									</div>
								))}
							</div>
							<div className="checkout-summary-line"><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div>
							<div className="checkout-summary-line"><span>Delivery charge</span><strong>{deliveryCharge === 0 ? 'Free' : `$${deliveryCharge.toFixed(2)}`}</strong></div>
							<div className="checkout-summary-total"><span>Total amount</span><strong>${total.toFixed(2)}</strong></div>
							{message && <p className={`checkout-form-message${Object.keys(errors).length ? ' has-errors' : ' is-success'}`} role={Object.keys(errors).length ? 'alert' : 'status'}>{message}</p>}
							<button className="checkout-place-order" type="submit" disabled={isSubmitting}>
								{isSubmitting ? 'Processing...' : form.paymentMethod === 'cod' ? 'Place COD Order' : 'Try Demo Payment'}
								<span aria-hidden="true">↗</span>
							</button>
							<p className="checkout-demo-note">Demo only. COD orders are saved locally; online methods show a simulated failure until a gateway is connected.</p>
							<Link className="checkout-back-link" to="/cart">← Return to cart</Link>
						</aside>
					</form>
				)}
			</main>
			<Footer />
		</div>
	)
}

export default Checkout

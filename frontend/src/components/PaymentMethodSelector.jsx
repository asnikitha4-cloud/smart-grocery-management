const paymentMethods = [
	{ value: 'upi', title: 'UPI Payment', detail: 'Use a UPI ID' },
	{ value: 'debit-card', title: 'Debit Card', detail: 'Secure hosted checkout' },
	{ value: 'credit-card', title: 'Credit Card', detail: 'Secure hosted checkout' },
	{ value: 'net-banking', title: 'Net Banking', detail: 'Choose your bank' },
	{ value: 'cod', title: 'Cash on Delivery', detail: 'Pay when your order arrives' },
]

function PaymentMethodSelector({ value, onChange }) {
	return (
		<div className="payment-options payment-method-grid">
			{paymentMethods.map((method) => (
				<label className={`payment-option${value === method.value ? ' is-selected' : ''}`} key={method.value}>
					<input
						type="radio"
						name="paymentMethod"
						value={method.value}
						checked={value === method.value}
						onChange={onChange}
					/>
					<span><strong>{method.title}</strong><small>{method.detail}</small></span>
				</label>
			))}
		</div>
	)
}

export default PaymentMethodSelector

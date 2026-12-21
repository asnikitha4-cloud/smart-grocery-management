function PaymentDetails({ method, values, onChange, errors }) {
	if (method === 'upi') {
		return (
			<div className="payment-details checkout-fields">
				<div className="checkout-field checkout-field-wide">
					<label htmlFor="upi-id">UPI ID</label>
					<input
						id="upi-id"
						name="upiId"
						type="text"
						placeholder="name@bank"
						value={values.upiId}
						onChange={onChange}
						aria-invalid={Boolean(errors.upiId)}
						aria-describedby={errors.upiId ? 'upi-id-error' : 'upi-id-help'}
					/>
					{errors.upiId
						? <span className="checkout-field-error" id="upi-id-error">{errors.upiId}</span>
						: <span className="payment-field-help" id="upi-id-help">For demo validation only. This ID is not saved or sent anywhere.</span>}
				</div>
			</div>
		)
	}

	if (method === 'debit-card' || method === 'credit-card') {
		return (
			<div className="payment-details checkout-fields">
				<div className="checkout-field checkout-field-wide">
					<label htmlFor="cardholder-name">Name on card</label>
					<input
						id="cardholder-name"
						name="cardholderName"
						type="text"
						autoComplete="cc-name"
						placeholder="As printed on the card"
						value={values.cardholderName}
						onChange={onChange}
						aria-invalid={Boolean(errors.cardholderName)}
						aria-describedby={errors.cardholderName ? 'cardholder-name-error' : 'card-payment-help'}
					/>
					{errors.cardholderName && <span className="checkout-field-error" id="cardholder-name-error">{errors.cardholderName}</span>}
				</div>
				<p className="payment-security-note" id="card-payment-help">
					Card number and CVV are not collected here. A future Razorpay integration should use its secure hosted checkout for card details.
				</p>
			</div>
		)
	}

	if (method === 'net-banking') {
		return (
			<div className="payment-details checkout-fields">
				<div className="checkout-field checkout-field-wide">
					<label htmlFor="bank-name">Select your bank</label>
					<select id="bank-name" name="bankName" value={values.bankName} onChange={onChange} aria-invalid={Boolean(errors.bankName)} aria-describedby={errors.bankName ? 'bank-name-error' : 'bank-name-help'}>
						<option value="">Choose a bank</option>
						<option value="sbi">State Bank of India</option>
						<option value="hdfc">HDFC Bank</option>
						<option value="icici">ICICI Bank</option>
						<option value="axis">Axis Bank</option>
						<option value="other">Other bank</option>
					</select>
					{errors.bankName
						? <span className="checkout-field-error" id="bank-name-error">{errors.bankName}</span>
						: <span className="payment-field-help" id="bank-name-help">Bank sign-in is not requested or collected in this demo.</span>}
				</div>
			</div>
		)
	}

	return (
		<p className="cod-payment-note">
			Pay in person when your groceries arrive. No online payment details are needed.
		</p>
	)
}

export default PaymentDetails
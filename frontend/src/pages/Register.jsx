
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'

function Register() {
        const navigate = useNavigate()
        const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false })
        const [showPassword, setShowPassword] = useState(false)
        const [showConfirmation, setShowConfirmation] = useState(false)
        const [errors, setErrors] = useState({})
        const [message, setMessage] = useState(null)
        const [loading, setLoading] = useState(false)

        function updateField(event) {
                const { name, value, checked, type } = event.target
                setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
                setErrors((current) => ({ ...current, [name]: '' }))
                setMessage(null)
        }

        async function handleSubmit(event) {
                event.preventDefault()
                const nextErrors = {}
                const email = form.email.trim()

                if (form.fullName.trim().length < 2) nextErrors.fullName = 'Enter your full name.'
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Enter a valid email address.'
                if (!/^\+?[\d\s().-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = 'Enter a valid phone number.'
                if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
                        nextErrors.password = 'Use at least 8 characters, including a letter and a number.'
                }
                if (!form.confirmPassword || form.confirmPassword !== form.password) nextErrors.confirmPassword = 'Passwords must match.'
                if (!form.terms) nextErrors.terms = 'Please agree to the Terms and Conditions.'

                setErrors(nextErrors)

                if (Object.keys(nextErrors).length > 0) {
                        setMessage({ type: 'error', text: 'Please check the highlighted fields.' })
                        return
                }

                setLoading(true)
                setMessage(null)

                try {
                        const response = await fetch('/api/auth/register', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({
                                        full_name: form.fullName.trim(),
                                        email,
                                        phone: form.phone.trim(),
                                        password: form.password
                                })
                        })

                        const data = await response.json()

                        if (!response.ok) {
                                throw new Error(data.error || 'Account creation failed.')
                        }

                        setMessage({ type: 'success', text: 'Account created successfully! Redirecting to login...' })
                        setForm({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false })

                        setTimeout(() => navigate('/login'), 1200)
                } catch (error) {
                        setMessage({ type: 'error', text: error.message || 'Unable to connect to the server.' })
                } finally {
                        setLoading(false)
                }
        }

        return (
                <div className="auth-page">
                        <Navbar />
                        <main className="auth-main auth-main-register">
                                <section className="auth-card register-card" aria-labelledby="register-title">
                                        <div className="auth-heading">
                                                <p className="section-kicker">A fresher kind of shopping</p>
                                                <h1 id="register-title">Join the good-food club.</h1>
                                                <p>Create your profile to make your next grocery run a little easier.</p>
                                        </div>

                                        <form className="auth-form" onSubmit={handleSubmit} noValidate>
                                                {message && <p className={`auth-message message-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>}

                                                <div className="auth-field">
                                                        <label htmlFor="register-name">Full name</label>
                                                        <input id="register-name" name="fullName" type="text" autoComplete="name" placeholder="Your full name" value={form.fullName} onChange={updateField} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'register-name-error' : undefined} />
                                                        {errors.fullName && <span className="field-error" id="register-name-error">{errors.fullName}</span>}
                                                </div>

                                                <div className="auth-field">
                                                        <label htmlFor="register-email">Email address</label>
                                                        <input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={updateField} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'register-email-error' : undefined} />
                                                        {errors.email && <span className="field-error" id="register-email-error">{errors.email}</span>}
                                                </div>

                                                <div className="auth-field">
                                                        <label htmlFor="register-phone">Phone number</label>
                                                        <input id="register-phone" name="phone" type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={form.phone} onChange={updateField} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'register-phone-error' : undefined} />
                                                        {errors.phone && <span className="field-error" id="register-phone-error">{errors.phone}</span>}
                                                </div>

                                                <div className="auth-field">
                                                        <label htmlFor="register-password">Password</label>
                                                        <div className="password-field">
                                                                <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={updateField} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'register-password-error' : undefined} />
                                                                <button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button>
                                                        </div>
                                                        {errors.password && <span className="field-error" id="register-password-error">{errors.password}</span>}
                                                </div>

                                                <div className="auth-field">
                                                        <label htmlFor="register-confirm-password">Confirm password</label>
                                                        <div className="password-field">
                                                                <input id="register-confirm-password" name="confirmPassword" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" value={form.confirmPassword} onChange={updateField} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined} />
                                                                <button className="password-toggle" type="button" onClick={() => setShowConfirmation((visible) => !visible)}>{showConfirmation ? 'Hide' : 'Show'}</button>
                                                        </div>
                                                        {errors.confirmPassword && <span className="field-error" id="register-confirm-error">{errors.confirmPassword}</span>}
                                                </div>

                                                <div className="terms-row">
                                                        <label className="auth-checkbox">
                                                                <input name="terms" type="checkbox" checked={form.terms} onChange={updateField} aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? 'register-terms-error' : undefined} />
                                                                <span>I agree to the <a href="#terms">Terms and Conditions</a></span>
                                                        </label>
                                                        {errors.terms && <span className="field-error" id="register-terms-error">{errors.terms}</span>}
                                                </div>

                                                <button className="auth-submit" type="submit" disabled={loading}>
                                                        {loading ? 'Creating account...' : 'Create account'} <span aria-hidden="true">→</span>
                                                </button>

                                                <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
                                        </form>
                                </section>
                        </main>
                        <Footer />
                </div>
        )
}

export default Register

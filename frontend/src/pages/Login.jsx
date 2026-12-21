
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function Login() {
  const { setCurrentUser } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', password: '', remember: false })
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    const { name, value, checked, type } = event.target
    setForm(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password
        })
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Login failed.')

      setCurrentUser(data.user)
      navigate('/orders')
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <Navbar />
      <main className="auth-main">
        <section className="auth-card">
          <div className="auth-heading">
            <p className="section-kicker">Welcome back</p>
            <h1>Good to see you again.</h1>
            <p>Sign in to pick up where your good-food plans left off.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {message && (
              <p className={`auth-message message-${message.type}`}>
                {message.text}
              </p>
            )}

            <div className="auth-field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                name="password"
                type="password"
                value={form.password}
                onChange={updateField}
                required
              />
            </div>

            <label className="auth-checkbox">
              <input
                name="remember"
                type="checkbox"
                checked={form.remember}
                onChange={updateField}
              />
              <span>Remember me</span>
            </label>

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <p className="auth-switch">
              New to Fresh Cart? <Link to="/register">Create an account</Link>
            </p>
          </form>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default Login

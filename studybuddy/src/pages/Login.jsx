import { useState } from 'react'
import { authenticateUser } from '../services/authService'

const Login = ({ onAuthSuccess, onNavigateToSignup }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.')
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      const session = await authenticateUser({ email, password })
      onAuthSuccess?.(session)
    } catch (authError) {
      setError(authError.message || 'Unable to sign in right now.')
    }
    setIsSubmitting(false)
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <p className="eyebrow">Welcome back</p>
        <h2>Log into StudyBuddy</h2>
        <p className="muted">Access your AI workspace, saved notes, streaks, and XP progress.</p>
      </header>
      <form className="auth-card__form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </label>
        {error && <p className="auth-card__error">{error}</p>}
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <p className="auth-card__switch">
        No account yet?{' '}
        <button
          type="button"
          className="auth-card__link"
          onClick={onNavigateToSignup}
          disabled={isSubmitting}
        >
          Create one instead
        </button>
      </p>
    </section>
  )
}

export default Login

import { useState } from 'react'
import { registerUser } from '../services/authService'

const Signup = ({ onAuthSuccess, onNavigateToLogin }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!name.trim() || !email.trim() || !password) {
      setError('Add your name, email, and a password to continue.')
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      const session = await registerUser({ name, email, password })
      onAuthSuccess?.(session)
    } catch (registrationError) {
      setError(registrationError.message || 'Unable to sign up right now.')
    }
    setIsSubmitting(false)
  }

  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <p className="eyebrow">Create workspace access</p>
        <h2>Sign up for StudyBuddy</h2>
        <p className="muted">Generate AI notes, flashcards, quizzes, and keep your streaks synced across devices.</p>
      </header>
      <form className="auth-card__form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Full name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ada Lovelace"
            autoComplete="name"
          />
        </label>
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
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
          />
        </label>
        {error && <p className="auth-card__error">{error}</p>}
        <button type="submit" className="btn" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <p className="auth-card__switch">
        Already have access?{' '}
        <button
          type="button"
          className="auth-card__link"
          onClick={onNavigateToLogin}
          disabled={isSubmitting}
        >
          Sign in here
        </button>
      </p>
    </section>
  )
}

export default Signup

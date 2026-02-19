const USERS_KEY = 'studybuddy.auth.users.v1'
const SESSION_KEY = 'studybuddy.auth.session.v1'

const isBrowser = typeof window !== 'undefined'

const encode = (value = '') => {
  try {
    if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
      return window.btoa(value)
    }
  } catch (error) {
    console.warn('Unable to access window.btoa', error)
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(value, 'utf-8').toString('base64')
  }
  return value
}

const generateId = () => {
  if (isBrowser && window.crypto?.randomUUID) {
    return window.crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const normalizeEmail = (email) => email?.trim().toLowerCase() || ''

const hashPassword = (password) => encode(password || '')

const readUsers = () => {
  if (!isBrowser) return []
  try {
    const raw = window.localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse stored users', error)
    return []
  }
}

const persistUsers = (users) => {
  if (!isBrowser) return
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

const readSession = () => {
  if (!isBrowser) return null
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return parsed
    }
    return null
  } catch (error) {
    console.warn('Unable to parse auth session', error)
    return null
  }
}

const persistSession = (session) => {
  if (!isBrowser) return
  if (!session) {
    window.localStorage.removeItem(SESSION_KEY)
    return
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

const buildSessionFromUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  secret: user.passwordHash,
})

const enrichSessionSecret = (session) => {
  if (!session || session.secret) return session
  const users = readUsers()
  const user = users.find((entry) => entry.email === normalizeEmail(session.email))
  if (!user) {
    return session
  }
  const enriched = { ...session, secret: user.passwordHash }
  persistSession(enriched)
  return enriched
}

export const getCurrentSession = () => enrichSessionSecret(readSession())

export const registerUser = ({ name, email, password }) => {
  const trimmedName = name?.trim()
  const normalizedEmail = normalizeEmail(email)
  if (!trimmedName) {
    throw new Error('Name is required.')
  }
  if (!normalizedEmail) {
    throw new Error('Email is required.')
  }
  if (!password || password.trim().length < 6) {
    throw new Error('Password must be at least 6 characters long.')
  }

  const users = readUsers()
  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error('An account with that email already exists.')
  }

  const user = {
    id: generateId(),
    name: trimmedName,
    email: normalizedEmail,
    passwordHash: hashPassword(password.trim()),
    createdAt: new Date().toISOString(),
  }

  const nextUsers = [user, ...users]
  persistUsers(nextUsers)
  const session = buildSessionFromUser(user)
  persistSession(session)
  return session
}

export const authenticateUser = ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail) {
    throw new Error('Email is required.')
  }
  if (!password) {
    throw new Error('Password is required.')
  }
  const users = readUsers()
  const user = users.find((entry) => entry.email === normalizedEmail)
  if (!user) {
    throw new Error('No account found for that email.')
  }
  if (user.passwordHash !== hashPassword(password)) {
    throw new Error('Incorrect password. Try again.')
  }

  const session = buildSessionFromUser(user)
  persistSession(session)
  return session
}

export const logoutUser = () => {
  persistSession(null)
}

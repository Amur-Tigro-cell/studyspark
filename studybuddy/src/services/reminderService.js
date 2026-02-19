const STORAGE_KEY = 'studybuddy.reminders.v1'
export const REMINDERS_EVENT = 'studybuddy:reminders-updated'

const isBrowser = typeof window !== 'undefined'
const DAY_MS = 24 * 60 * 60 * 1000

const broadcastReminders = (reminders) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(REMINDERS_EVENT, { detail: reminders }))
}

const safeParse = (raw) => {
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse reminders from storage', error)
    return []
  }
}

export const getReminders = () => {
  if (!isBrowser) return []
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  return safeParse(raw)
}

const persistReminders = (reminders) => {
  if (!isBrowser) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders))
  broadcastReminders(reminders)
}

const withReminders = (mutator) => {
  const current = getReminders()
  const next = mutator(current)
  persistReminders(next)
  return next
}

const buildReminder = ({ type, title, dueAt, notes }) => ({
  id: (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type: type || 'daily',
  title: title?.trim() || 'Study reminder',
  repeat: 'once',
  dueAt,
  notes: notes?.trim() || '',
  completed: false,
  snoozedUntil: null,
  lastNotifiedAt: null,
  createdAt: new Date().toISOString(),
})

const normalizeDueAtForRepeat = (dueAt, repeat) => {
  if (!dueAt || repeat !== 'daily') {
    return dueAt
  }
  const timestamp = new Date(dueAt).getTime()
  if (Number.isNaN(timestamp)) {
    return dueAt
  }
  if (timestamp <= Date.now()) {
    const diff = Date.now() - timestamp
    const daysAhead = Math.floor(diff / DAY_MS) + 1
    return new Date(timestamp + daysAhead * DAY_MS).toISOString()
  }
  return dueAt
}

const nextDailyOccurrence = (dueAt) => {
  const baseTimestamp = dueAt ? new Date(dueAt).getTime() : Date.now()
  const safeBase = Number.isNaN(baseTimestamp) ? Date.now() : baseTimestamp
  return new Date(safeBase + DAY_MS).toISOString()
}

export const addReminder = (reminderInput) =>
  withReminders((reminders) => {
    const repeat = reminderInput.repeat === 'daily' ? 'daily' : 'once'
    const normalizedDueAt = normalizeDueAtForRepeat(reminderInput.dueAt, repeat)
    const reminder = {
      ...buildReminder(reminderInput),
      repeat,
      dueAt: normalizedDueAt,
    }
    return [reminder, ...reminders].slice(0, 100)
  })

const updateReminder = (id, updater) =>
  withReminders((reminders) =>
    reminders.map((reminder) => (reminder.id === id ? { ...reminder, ...updater(reminder) } : reminder)),
  )

export const toggleReminderComplete = (id, completed = true) =>
  updateReminder(id, (reminder) => ({
    completed,
    snoozedUntil: completed ? null : reminder.snoozedUntil,
  }))

export const snoozeReminder = (id, minutes = 15) => {
  const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString()
  return updateReminder(id, () => ({ snoozedUntil: snoozeUntil, completed: false }))
}

export const markReminderNotified = (id, options = {}) =>
  updateReminder(id, (reminder) => {
    const patch = { lastNotifiedAt: new Date().toISOString() }
    if (options.rollRecurring && reminder.repeat === 'daily') {
      patch.dueAt = nextDailyOccurrence(reminder.dueAt)
      patch.snoozedUntil = null
      patch.completed = false
    }
    return patch
  })

export const deleteReminder = (id) =>
  withReminders((reminders) => reminders.filter((reminder) => reminder.id !== id))

export const getDueReminders = (now = Date.now()) => {
  const reminders = getReminders()
  return reminders.filter((reminder) => {
    if (reminder.completed) return false
    const dueTime = reminder.dueAt ? new Date(reminder.dueAt).getTime() : null
    if (!dueTime) return false
    if (reminder.snoozedUntil && new Date(reminder.snoozedUntil).getTime() > now) {
      return false
    }
    return dueTime <= now
  })
}

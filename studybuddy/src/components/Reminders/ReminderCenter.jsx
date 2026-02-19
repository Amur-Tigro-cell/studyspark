import { useEffect, useMemo, useState } from 'react'
import {
  addReminder,
  deleteReminder,
  getReminders,
  markReminderNotified,
  REMINDERS_EVENT,
  snoozeReminder,
  toggleReminderComplete,
} from '../../services/reminderService'

const reminderTypes = [
  { id: 'daily', label: 'Daily study goal', placeholder: 'Write 2 pages, review flashcards, ...' },
  { id: 'exam', label: 'Upcoming exam', placeholder: 'Chemistry midterm on March 5' },
  { id: 'unfinished', label: 'Unfinished topic', placeholder: 'Finish linked list practice' },
]

const defaultForm = () => ({
  type: 'daily',
  title: '',
  date: new Date().toISOString().slice(0, 10),
  time: '09:00',
  notes: '',
  repeatDaily: true,
})

const toIsoDateTime = (date, time) => {
  if (!date) return null
  const safeTime = time || '09:00'
  return new Date(`${date}T${safeTime}`)?.toISOString()
}

const formatRelative = (isoValue, reference = Date.now()) => {
  if (!isoValue) return 'No due date'
  const due = new Date(isoValue).getTime()
  if (Number.isNaN(due)) return 'No due date'
  const diffMinutes = Math.round((due - reference) / (60 * 1000))
  if (diffMinutes <= 0) {
    return 'Due now'
  }
  if (diffMinutes < 60) {
    return `Due in ${diffMinutes} min`
  }
  if (diffMinutes < 60 * 24) {
    return `Due in ${(diffMinutes / 60).toFixed(1)} h`
  }
  const days = Math.round(diffMinutes / (60 * 24))
  return `Due in ${days} day${days === 1 ? '' : 's'}`
}

const reminderBadge = {
  daily: { label: 'Daily', className: 'tag tag--daily' },
  exam: { label: 'Exam', className: 'tag tag--exam' },
  unfinished: { label: 'Unfinished', className: 'tag tag--unfinished' },
}

const formatTimeOfDay = (isoValue) => {
  if (!isoValue) return ''
  const date = new Date(isoValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const ReminderCenter = () => {
  const [reminders, setReminders] = useState(() => getReminders())
  const [form, setForm] = useState(defaultForm)
  const [alerts, setAlerts] = useState([])
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const syncReminders = (event) => {
      if (event?.detail) {
        setReminders(event.detail)
      } else {
        setReminders(getReminders())
      }
    }
    window.addEventListener(REMINDERS_EVENT, syncReminders)
    return () => window.removeEventListener(REMINDERS_EVENT, syncReminders)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !reminders.length) return undefined
    const checkDue = () => {
      const dueReminders = reminders.filter((reminder) => {
        if (reminder.completed) return false
        if (!reminder.dueAt) return false
        const dueTime = new Date(reminder.dueAt).getTime()
        if (Number.isNaN(dueTime)) return false
        if (reminder.snoozedUntil && new Date(reminder.snoozedUntil).getTime() > Date.now()) {
          return false
        }
        if (reminder.lastNotifiedAt) {
          const last = new Date(reminder.lastNotifiedAt).getTime()
          if (Date.now() - last < 15 * 60 * 1000) {
            return false
          }
        }
        return dueTime <= Date.now()
      })

      dueReminders.forEach((reminder) => {
        const body = reminder.notes?.length ? reminder.notes : 'Time to move this task forward.'
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('StudyBuddy Reminder', { body })
        } else if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission()
        }
        setAlerts((queue) => [{ id: reminder.id, title: reminder.title, description: body }, ...queue].slice(0, 5))
        markReminderNotified(reminder.id, { rollRecurring: reminder.repeat === 'daily' })
      })
    }

    checkDue()
    const interval = setInterval(checkDue, 60 * 1000)
    return () => clearInterval(interval)
  }, [reminders])

  const stats = useMemo(() => {
    const dueSoon = reminders.filter((reminder) => {
      if (reminder.completed) return false
      if (!reminder.dueAt) return false
      const dueTime = new Date(reminder.dueAt).getTime()
      if (Number.isNaN(dueTime)) return false
      const within12h = dueTime - now <= 12 * 60 * 60 * 1000
      return dueTime >= now || within12h
    })

    const overdue = reminders.filter((reminder) => {
      if (reminder.completed || !reminder.dueAt) return false
      return new Date(reminder.dueAt).getTime() < now
    })

    const examsScheduled = reminders.filter((reminder) => reminder.type === 'exam').length

    return {
      total: reminders.length,
      dueSoon,
      overdue,
      examsScheduled,
    }
  }, [reminders, now])

  const upcoming = useMemo(
    () =>
      reminders
        .filter((reminder) => !reminder.completed)
        .sort((a, b) => new Date(a.dueAt || a.createdAt) - new Date(b.dueAt || b.createdAt))
        .slice(0, 6),
    [reminders],
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!form.title.trim()) {
      return
    }
    const dueAt = toIsoDateTime(form.date, form.time)
    const repeat = form.type === 'daily' && form.repeatDaily ? 'daily' : 'once'
    addReminder({ type: form.type, title: form.title, dueAt, notes: form.notes, repeat })
    setForm(defaultForm)
  }

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    if (name === 'type') {
      setForm((current) => ({ ...current, type: value, repeatDaily: value === 'daily' }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleRepeatToggle = (event) => {
    const checked = event.target.checked
    setForm((current) => ({ ...current, repeatDaily: checked }))
    if (checked && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  const handleComplete = (id) => toggleReminderComplete(id, true)
  const handleSnooze = (id, minutes = 15) => snoozeReminder(id, minutes)

  const removeAlert = (id) => setAlerts((queue) => queue.filter((alert) => alert.id !== id))

  return (
    <section className="card reminder-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Reminder center</p>
          <h3>Stay ahead of exams and daily goals</h3>
        </div>
        <p className="muted">
          Set reminders for daily reps, flag upcoming exams, and nudge unfinished topics before they slip.
        </p>
      </header>

      {alerts.length > 0 && (
        <div className="reminder-alerts">
          {alerts.map((alert) => (
            <article key={alert.id} className="reminder-alert">
              <div>
                <p className="reminder-alert__title">{alert.title}</p>
                <p className="muted">{alert.description}</p>
              </div>
              <button type="button" className="btn ghost" onClick={() => removeAlert(alert.id)}>
                Dismiss
              </button>
            </article>
          ))}
        </div>
      )}

      <form className="reminder-form" onSubmit={handleSubmit}>
        <div className="reminder-form__row">
          <label className="field">
            <span>Reminder type</span>
            <select name="type" value={form.type} onChange={handleFieldChange}>
              {reminderTypes.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Title</span>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleFieldChange}
              placeholder={reminderTypes.find((type) => type.id === form.type)?.placeholder}
            />
          </label>
        </div>
        <div className="reminder-form__row">
          <label className="field">
            <span>Due date</span>
            <input type="date" name="date" value={form.date} onChange={handleFieldChange} />
          </label>
          <label className="field">
            <span>Time</span>
            <input type="time" name="time" value={form.time} onChange={handleFieldChange} />
          </label>
          <label className="field">
            <span>Notes</span>
            <input type="text" name="notes" value={form.notes} onChange={handleFieldChange} placeholder="Optional" />
          </label>
        </div>
        {form.type === 'daily' && (
          <label className="reminder-repeat" htmlFor="repeat-daily-toggle">
            <input
              id="repeat-daily-toggle"
              type="checkbox"
              name="repeatDaily"
              checked={form.repeatDaily}
              onChange={handleRepeatToggle}
            />
            <div>
              <p>Ping me every day at this time</p>
              <span>Great for morning/evening study anchors</span>
            </div>
          </label>
        )}
        <div className="reminder-form__actions">
          <button type="submit" className="btn">
            Save reminder
          </button>
          <p className="muted">
            {stats.overdue.length} overdue · {stats.dueSoon.length} due soon · {stats.examsScheduled} exams scheduled
          </p>
        </div>
      </form>

      <div className="reminder-list">
        {upcoming.length === 0 && <p className="muted">No reminders yet. Add one above to start.</p>}
        {upcoming.map((reminder) => {
          const badge = reminderBadge[reminder.type] || reminderBadge.daily
          const relative = formatRelative(reminder.dueAt, now)
          return (
            <article key={reminder.id} className={`reminder-item ${reminder.completed ? 'completed' : ''}`}>
              <div>
                <span className={badge.className}>{badge.label}</span>
                <p className="reminder-item__title">{reminder.title}</p>
                <p className="reminder-item__meta">{relative}</p>
                {reminder.repeat === 'daily' && (
                  <p className="reminder-item__repeat">Daily schedule • {formatTimeOfDay(reminder.dueAt)}</p>
                )}
                {reminder.notes && <p className="muted">{reminder.notes}</p>}
              </div>
              <div className="reminder-item__actions">
                {!reminder.completed && (
                  <>
                    <button type="button" className="btn ghost" onClick={() => handleSnooze(reminder.id, 15)}>
                      Snooze 15m
                    </button>
                    <button type="button" className="btn ghost" onClick={() => handleComplete(reminder.id)}>
                      Mark done
                    </button>
                  </>
                )}
                {reminder.completed && <span className="tag tag--done">Completed</span>}
                <button type="button" className="btn ghost" onClick={() => deleteReminder(reminder.id)}>
                  Remove
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default ReminderCenter

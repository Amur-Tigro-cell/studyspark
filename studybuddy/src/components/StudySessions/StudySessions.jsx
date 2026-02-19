import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getStoredSessions, saveStudySession } from '../../services/sessionService'

const getDefaultForm = () => ({
  topic: '',
  timeSpent: 45,
  quizScore: 80,
  date: new Date().toISOString().split('T')[0],
})

const describeDuration = (minutes) => {
  if (!minutes || Number.isNaN(minutes)) return '0 min'
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (!hrs) return `${mins} min`
  if (!mins) return `${hrs} hr${hrs > 1 ? 's' : ''}`
  return `${hrs}h ${mins}m`
}

const StudySessions = () => {
  const [form, setForm] = useState(getDefaultForm)
  const [sessions, setSessions] = useState(() => getStoredSessions())
  const [status, setStatus] = useState(null)
  const [xpToast, setXpToast] = useState(null)
  const toastTimerRef = useRef(null)

  useEffect(() => () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
  }, [])

  const pushXpToast = (award) => {
    if (!award || !award.awardedXp) return
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    setXpToast({
      amount: award.awardedXp,
      leveledUp: award.leveledUp,
    })
    toastTimerRef.current = setTimeout(() => {
      setXpToast(null)
      toastTimerRef.current = null
    }, 3500)
  }

  const aggregated = useMemo(() => {
    if (!sessions.length) {
      return { totalMinutes: 0, averageScore: 0 }
    }
    const totalMinutes = sessions.reduce((total, session) => total + session.timeSpent, 0)
    const averageScore = Math.round(
      sessions.reduce((total, session) => total + session.quizScore, 0) / sessions.length,
    )
    return { totalMinutes, averageScore }
  }, [sessions])

  const handleChange = (event) => {
    const { name, value } = event.target
    if (name === 'timeSpent' || name === 'quizScore') {
      setForm((current) => ({ ...current, [name]: Number(value) }))
      return
    }
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!form.topic.trim()) {
      setStatus('error')
      return
    }

    const { sessions: nextSessions, xpAward } = saveStudySession(form)
    setSessions(nextSessions)
    pushXpToast(xpAward)
    setForm(() => ({ ...getDefaultForm(), topic: '' }))
    setStatus('saved')
  }

  const recentSessions = sessions.slice(0, 5)

  return (
    <section className="card sessions-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Session log</p>
          <h3>Record your reps</h3>
        </div>
        {sessions.length ? (
          <div className="sessions-card__stats">
            <div>
              <p className="muted">Total time</p>
              <p className="sessions-card__stat-value">{describeDuration(aggregated.totalMinutes)}</p>
            </div>
            <div>
              <p className="muted">Avg quiz score</p>
              <p className="sessions-card__stat-value">{aggregated.averageScore}%</p>
            </div>
          </div>
        ) : (
          <p className="muted">Log each sprint so your dashboard reflects real progress.</p>
        )}
      </header>

      <form className="sessions-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Topic / goal</span>
          <input
            type="text"
            name="topic"
            value={form.topic}
            onChange={handleChange}
            placeholder="Dynamic programming, brand strategy, ..."
          />
        </label>
        <div className="sessions-form__row">
          <label className="field">
            <span>Time spent (minutes)</span>
            <input type="number" name="timeSpent" min="5" max="480" value={form.timeSpent} onChange={handleChange} />
          </label>
          <label className="field">
            <span>Quiz score (%)</span>
            <input type="number" name="quizScore" min="0" max="100" value={form.quizScore} onChange={handleChange} />
          </label>
          <label className="field">
            <span>Date</span>
            <input type="date" name="date" value={form.date} onChange={handleChange} />
          </label>
        </div>
        <div className="sessions-form__actions">
          <button type="submit" className="btn">
            Save session
          </button>
          {status === 'saved' && <p className="muted">Session added. Keep the streak.</p>}
          {status === 'error' && <p className="muted">Add a topic so we know what you tackled.</p>}
        </div>
      </form>

      <AnimatePresence>
        {xpToast && (
          <motion.div
            key={`${xpToast.amount}-${xpToast.leveledUp}`}
            className={`xp-toast ${xpToast.leveledUp ? 'xp-toast--level-up' : ''}`}
            initial={{ scale: 0.6, opacity: 0, y: 24, filter: 'blur(6px)', boxShadow: '0 0 0 rgba(0,0,0,0)' }}
            animate={{
              scale: 1,
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              boxShadow: xpToast.leveledUp
                ? '0 18px 55px rgba(129, 76, 255, 0.45)'
                : '0 12px 35px rgba(0, 0, 0, 0.25)',
            }}
            exit={{ opacity: 0, y: -20, scale: 0.85, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
          >
            <strong>+{xpToast.amount} XP</strong>
            <span>{xpToast.leveledUp ? 'Level up! Study momentum unlocked.' : 'Focus time converted to XP.'}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sessions-history">
        <div className="sessions-history__header">
          <p className="eyebrow">Last sessions</p>
          <p className="muted">Latest five entries are shown. Logs are stored locally.</p>
        </div>
        {recentSessions.length ? (
          <ul className="sessions-list">
            {recentSessions.map((session) => (
              <li key={session.id} className="sessions-item">
                <div>
                  <p className="sessions-item__topic">{session.topic}</p>
                  <p className="muted">{new Date(session.date).toLocaleDateString()}</p>
                </div>
                <div className="sessions-item__metrics">
                  <span>{describeDuration(session.timeSpent)}</span>
                  <span>{session.quizScore}%</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Nothing logged yet. Capture the first study block to start measuring.</p>
        )}
      </div>
    </section>
  )
}

export default StudySessions

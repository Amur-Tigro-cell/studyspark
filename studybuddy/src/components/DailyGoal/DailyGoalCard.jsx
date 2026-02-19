import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { DAILY_GOAL_EVENT, getDailyGoal, saveDailyGoal } from '../../services/dailyGoalService'
import { getStoredSessions, SESSIONS_EVENT } from '../../services/sessionService'

const getTodayKey = () => new Date().toISOString().split('T')[0]

const buildMessage = (progress, todayMinutes) => {
  if (progress >= 100) {
    return 'Goal crushed—log another block to build buffer.'
  }
  if (todayMinutes === 0) {
    return 'Start your first sprint to chase today\'s goal.'
  }
  if (progress >= 60) {
    return 'You are over halfway there. Keep the rhythm.'
  }
  return 'Short focused reps will close the gap fast.'
}

const DailyGoalCardComponent = ({ variant = 'default' }) => {
  const [goal, setGoal] = useState(() => getDailyGoal())
  const [sessions, setSessions] = useState(() => getStoredSessions())
  const [inputMinutes, setInputMinutes] = useState(goal.minutes)
  const [status, setStatus] = useState(null)
  const statusTimerRef = useRef(null)

  useEffect(() => () => {
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current)
      statusTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleSessions = (event) => {
      if (event?.detail) {
        setSessions(event.detail)
        return
      }
      setSessions(getStoredSessions())
    }
    window.addEventListener(SESSIONS_EVENT, handleSessions)
    return () => window.removeEventListener(SESSIONS_EVENT, handleSessions)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleGoal = (event) => {
      if (event?.detail) {
        setGoal(event.detail)
        return
      }
      setGoal(getDailyGoal())
    }
    window.addEventListener(DAILY_GOAL_EVENT, handleGoal)
    return () => window.removeEventListener(DAILY_GOAL_EVENT, handleGoal)
  }, [])

  useEffect(() => {
    setInputMinutes(goal.minutes)
  }, [goal.minutes])

  const summary = useMemo(() => {
    const todayKey = getTodayKey()
    const todayMinutes = sessions.reduce((total, session) => {
      if (!session?.date) return total
      return session.date === todayKey ? total + (session.timeSpent || 0) : total
    }, 0)

    const goalMinutes = goal.minutes || 0
    const progress = goalMinutes ? Math.min(100, Math.round((todayMinutes / goalMinutes) * 100)) : 0
    const remaining = goalMinutes ? Math.max(goalMinutes - todayMinutes, 0) : 0
    return {
      todayMinutes,
      goalMinutes,
      progress,
      remaining,
      message: buildMessage(progress, todayMinutes),
    }
  }, [goal.minutes, sessions])

  const handleSubmit = (event) => {
    event.preventDefault()
    const parsed = Number(inputMinutes)
    if (Number.isNaN(parsed) || parsed <= 0) {
      setStatus('error')
      return
    }
    const nextGoal = saveDailyGoal(parsed)
    setGoal(nextGoal)
    setStatus('saved')
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current)
    }
    statusTimerRef.current = setTimeout(() => {
      setStatus(null)
      statusTimerRef.current = null
    }, 2500)
  }

  return (
    <section className={`card daily-goal-card daily-goal-card--${variant}`}>
      <header className="card__header">
        <div>
          <p className="eyebrow">Daily target</p>
          <h3>Stay on pace today</h3>
        </div>
        <p className="muted">Track today\'s focus minutes and adjust the target anytime.</p>
      </header>

      <div className="daily-goal__progress">
        <div>
          <p className="muted">Today\'s focus</p>
          <p className="daily-goal__value">
            {summary.todayMinutes}
            <span>/ {summary.goalMinutes || 0} min</span>
          </p>
          <p className="muted">{summary.message}</p>
        </div>
        <div className="daily-goal__meter">
          <div className="daily-goal__bar">
            <span style={{ width: `${summary.progress}%` }} />
          </div>
          <p className="muted">
            {summary.progress >= 100 ? 'Goal completed 🎉' : `${summary.remaining} min remaining`}
          </p>
        </div>
      </div>

      <form className="daily-goal__form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Minutes per day</span>
          <input
            type="number"
            min="15"
            max="600"
            value={inputMinutes}
            onChange={(event) => setInputMinutes(Number(event.target.value))}
          />
        </label>
        <button type="submit" className="btn">
          Update goal
        </button>
        {status === 'saved' && <span className="muted">Goal updated.</span>}
        {status === 'error' && <span className="muted">Enter a positive number.</span>}
      </form>
    </section>
  )
}

const DailyGoalCard = memo(DailyGoalCardComponent)
DailyGoalCard.displayName = 'DailyGoalCard'

export default DailyGoalCard

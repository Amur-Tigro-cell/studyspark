import { useEffect, useMemo, useState } from 'react'
import { buildStreakReport } from '../../services/streakService'
import { getStoredSessions, SESSIONS_EVENT } from '../../services/sessionService'

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const StreakTracker = () => {
  const [sessions, setSessions] = useState(() => getStoredSessions())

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

  const report = useMemo(() => buildStreakReport(sessions), [sessions])
  const nextTier = report.rewardStatus.nextTier

  return (
    <section className="card streak-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Consistency tracker</p>
          <h3>Study streak rewards</h3>
        </div>
        <p className="muted">Log at least one session per day to keep your reward ladder climbing.</p>
      </header>

      <div className="streak-card__stats">
        <article>
          <p className="label">Current streak</p>
          <p className="value">{report.currentStreak} days</p>
          <p className="muted">Chain every day for bonus XP.</p>
        </article>
        <article>
          <p className="label">Longest run</p>
          <p className="value">{report.longestStreak} days</p>
          <p className="muted">Aim to beat this benchmark.</p>
        </article>
        <article>
          <p className="label">Last study day</p>
          <p className="value">{formatDate(report.lastStudyDate)}</p>
          <p className="muted">Keep it within 24h to protect the streak.</p>
        </article>
      </div>

      <div className="streak-timeline">
        <div className="streak-timeline__header">
          <p className="eyebrow">Last 7 days</p>
          <p className="muted">{nextTier ? `Reach ${nextTier.days} days to unlock ${nextTier.title}.` : 'Max tier achieved!'}</p>
        </div>
        <div className="streak-timeline__list">
          {report.timeline.map((day) => (
            <div key={day.date} className={`streak-day ${day.studied ? 'streak-day--hit' : ''} ${day.isToday ? 'streak-day--today' : ''}`}>
              <span>{day.label.slice(0, 3)}</span>
              <small>{day.studied ? 'Hit' : 'Rest'}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="streak-rewards">
        <div className="streak-rewards__header">
          <p className="eyebrow">Reward ladder</p>
          <p className="muted">Earn bonuses as your streak grows.</p>
        </div>
        <ul className="streak-rewards__list">
          {report.rewardStatus.tiers.map((tier) => (
            <li key={tier.id} className={`streak-reward ${tier.achieved ? 'streak-reward--earned' : ''}`}>
              <div>
                <p className="reward-title">{tier.title}</p>
                <p className="muted">{tier.days}-day streak · {tier.reward}</p>
              </div>
              <div className="reward-progress">
                <div className="reward-progress__bar">
                  <span style={{ width: `${tier.progress}%` }} />
                </div>
                <p className="muted">{tier.achieved ? 'Unlocked' : `${tier.progress}% toward reward`}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default StreakTracker

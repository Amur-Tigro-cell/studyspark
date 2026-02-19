import { useEffect, useMemo, useState } from 'react'
import { buildGamificationProfile } from '../../services/gamificationService'
import { getStoredSessions, SESSIONS_EVENT } from '../../services/sessionService'
import { getXpSnapshot, XP_EVENT } from '../../services/xpService'

const formatMinutes = (minutes) => {
  if (!minutes) return '0 min'
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (!hrs) return `${mins} min`
  if (!mins) return `${hrs} hr${hrs > 1 ? 's' : ''}`
  return `${hrs}h ${mins}m`
}

const formatDate = (isoString) => {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const formatTimestamp = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const GamificationPanel = () => {
  const [sessions, setSessions] = useState(() => getStoredSessions())
  const [xpSnapshot, setXpSnapshot] = useState(() => getXpSnapshot())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const syncSessions = () => {
      setSessions(getStoredSessions())
    }
    window.addEventListener(SESSIONS_EVENT, syncSessions)
    return () => window.removeEventListener(SESSIONS_EVENT, syncSessions)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleXp = (event) => {
      if (event?.detail) {
        setXpSnapshot(event.detail)
        return
      }
      setXpSnapshot(getXpSnapshot())
    }
    window.addEventListener(XP_EVENT, handleXp)
    return () => window.removeEventListener(XP_EVENT, handleXp)
  }, [])

  const profile = useMemo(() => buildGamificationProfile(sessions, xpSnapshot), [sessions, xpSnapshot])
  const badgesEarned = profile.badges.filter((badge) => badge.earned).length
  const nextGoal = profile.xpToNext
    ? `Earn ${profile.xpToNext} XP to reach level ${profile.level + 1}.`
    : 'You just leveled up! Log another session to chase the next badge.'
  const xpHistory = profile.xpHistory || []

  return (
    <section className="card gamification-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Progress engine</p>
          <h3>Gamified streaks</h3>
        </div>
        <p className="muted">Consistency converts to XP, levels, and badges so each sprint feels rewarding.</p>
      </header>

      <div className="xp-meter">
        <div>
          <p className="xp-meter__label">XP</p>
          <p className="xp-meter__value">{profile.xp}</p>
        </div>
        <div>
          <p className="xp-meter__label">Level</p>
          <p className="xp-meter__value">{profile.level}</p>
        </div>
        <div className="xp-meter__progress">
          <div className="xp-meter__bar">
            <span style={{ width: `${profile.levelProgress}%` }} />
          </div>
          <p className="muted">
            {profile.levelProgress}% toward level {profile.level + 1}. {nextGoal}
          </p>
        </div>
      </div>

      <div className="gamification-stats">
        <div>
          <p className="gamification-stats__label">Current streak</p>
          <p className="gamification-stats__value">{profile.streakDays} days</p>
        </div>
        <div>
          <p className="gamification-stats__label">Longest streak</p>
          <p className="gamification-stats__value">{profile.longestStreak} days</p>
        </div>
        <div>
          <p className="gamification-stats__label">Last study day</p>
          <p className="gamification-stats__value">{formatDate(profile.lastStudyDate)}</p>
        </div>
        <div>
          <p className="gamification-stats__label">Total focus time</p>
          <p className="gamification-stats__value">{formatMinutes(profile.stats.totalMinutes)}</p>
        </div>
        <div>
          <p className="gamification-stats__label">Avg quiz score</p>
          <p className="gamification-stats__value">{profile.stats.averageScore}%</p>
        </div>
        <div>
          <p className="gamification-stats__label">Sessions logged</p>
          <p className="gamification-stats__value">{profile.stats.sessionCount}</p>
        </div>
      </div>

      <div className="badge-grid">
        <div className="badge-grid__header">
          <p className="eyebrow">Badges</p>
          <p className="muted">
            {badgesEarned} / {profile.badges.length} unlocked
          </p>
        </div>
        <div className="badge-grid__list">
          {profile.badges.map((badge) => (
            <article
              key={badge.id}
              className={`badge-card ${badge.earned ? 'badge-card--earned' : 'badge-card--locked'}`}
            >
              <div>
                <p className="badge-card__title">{badge.title}</p>
                <p className="muted">{badge.description}</p>
              </div>
              <span className="badge-card__status">{badge.earned ? 'Earned' : 'Locked'}</span>
            </article>
          ))}
        </div>
      </div>

      {!sessions.length && (
        <p className="muted gamification-empty">
          No sessions logged yet. Capture your next focus sprint to start earning XP and streak rewards.
        </p>
      )}

      <div className="xp-history">
        <div className="xp-history__header">
          <p className="eyebrow">Recent XP</p>
          <p className="muted">Latest milestones and rewards.</p>
        </div>
        {xpHistory.length ? (
          <ul className="xp-history__list">
            {xpHistory.map((event) => (
              <li key={event.id} className="xp-history__item">
                <div>
                  <p className="xp-history__amount">+{event.amount} XP</p>
                  <p className="muted">{event.note || event.source}</p>
                </div>
                <div className="xp-history__meta">
                  <span className="xp-history__source">{event.source}</span>
                  <span className="muted">{formatTimestamp(event.timestamp)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Complete a study session or quiz to start filling this timeline.</p>
        )}
      </div>
    </section>
  )
}

export default GamificationPanel

import { memo } from 'react'
import Dashboard from '../components/Dashboard/Dashboard'
import GamificationPanel from '../components/Gamification/GamificationPanel'
import ReminderCenter from '../components/Reminders/ReminderCenter'
import MobileActions from '../components/MobileActions/MobileActions'

const Home = memo(({ onNavigateToStudy }) => (
  <section className="page home-page">
    <div className="hero">
      <div>
        <p className="eyebrow">February focus plan</p>
        <h1>Design smarter reps, not longer nights.</h1>
        <p className="muted">
          StudyBuddy blends AI generated notes, adaptive flashcards, and quick mastery checks so you can ship
          meaningful progress every single session.
        </p>
        <div className="hero__ctas">
          <button type="button" className="btn" onClick={onNavigateToStudy}>
            Start a study sprint
          </button>
          <button type="button" className="btn ghost" onClick={onNavigateToStudy}>
            Jump to workspace
          </button>
        </div>
      </div>
      <ul className="hero__tags">
        <li>Idea to outline in 30s</li>
        <li>Evidence based learning</li>
        <li>Built for creative focus</li>
      </ul>
    </div>
    <MobileActions onNavigate={onNavigateToStudy} />
    <Dashboard />
    <GamificationPanel />
    <ReminderCenter />
  </section>
))

Home.displayName = 'Home'

export default Home

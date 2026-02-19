const actions = [
  {
    id: 'notes',
    label: 'AI Notes',
    description: 'Instant topic summaries',
    accent: 'notes',
    emoji: '📝',
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    description: 'Swipe through core facts',
    accent: 'flashcards',
    emoji: '🎯',
  },
  {
    id: 'quiz',
    label: 'Quiz Check',
    description: 'One question mastery test',
    accent: 'quiz',
    emoji: '⚡',
  },
]

const MobileActions = ({ onNavigate }) => (
  <section className="mobile-actions">
    <header>
      <p className="eyebrow">Quick start</p>
      <h3>Where do you want to focus?</h3>
      <p className="muted">Large tap targets keep you moving even on the smallest screens.</p>
    </header>
    <div className="mobile-actions__grid">
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          className={`mobile-action mobile-action--${action.accent}`}
          onClick={onNavigate}
        >
          <span className="mobile-action__emoji" aria-hidden="true">
            {action.emoji}
          </span>
          <div>
            <p className="mobile-action__label">{action.label}</p>
            <p className="muted">{action.description}</p>
          </div>
        </button>
      ))}
    </div>
  </section>
)

export default MobileActions

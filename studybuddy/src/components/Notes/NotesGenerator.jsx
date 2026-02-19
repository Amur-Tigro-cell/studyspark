import { useState } from 'react'
import { generateNotes, generateQuizFromNotes } from '../../services/aiService'
import { saveNotesEntry } from '../../services/notesLibraryService'

const buildMarkdownFromOutline = (outline) => {
  if (!outline) return ''
  const lines = [
    `# ${outline.topic}`,
    '',
    outline.summary,
    '',
    '## Study Outcomes',
  ]

  outline.outcomes?.forEach((item) => lines.push(`- ${item}`))

  lines.push('', '## Pillars')
  outline.pillars?.forEach((pillar) => {
    lines.push(`### ${pillar.title}`)
    pillar.bullets?.forEach((bullet) => lines.push(`- ${bullet}`))
    lines.push('')
  })

  if (outline.practiceRoutine) {
    lines.push('## Guided Example', outline.practiceRoutine.scenario)
    outline.practiceRoutine.steps?.forEach((step, index) => lines.push(`${index + 1}. ${step}`))
    lines.push('')
  }

  if (outline.retentionHooks?.length) {
    lines.push('## Memory Hooks')
    outline.retentionHooks.forEach((hook) => lines.push(`- ${hook}`))
    lines.push('')
  }

  if (outline.checkpoints?.length) {
    lines.push('## Self-check Questions')
    outline.checkpoints.forEach((checkpoint) => lines.push(`- ${checkpoint}`))
  }

  return lines.join('\n')
}

const NotesGenerator = ({ onTopicReady }) => {
  const [topic, setTopic] = useState('Neural Networks')
  const [outline, setOutline] = useState(null)
  const [notesMarkdown, setNotesMarkdown] = useState('')
  const [noteQuestions, setNoteQuestions] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState(null)

  const handleGenerate = async () => {
    if (!topic.trim()) {
      return
    }

    setIsLoading(true)
    setSaveStatus(null)
    setNoteQuestions([])
    const trimmedTopic = topic.trim()
    try {
      const generatedOutline = await generateNotes(trimmedTopic)
      const markdown = buildMarkdownFromOutline(generatedOutline)
      const quizSeeds = await generateQuizFromNotes({ topic: trimmedTopic, outline: generatedOutline, markdown })
      setOutline(generatedOutline)
      setNotesMarkdown(markdown)
      setNoteQuestions(quizSeeds)
      onTopicReady?.({
        topic: trimmedTopic,
        outline: generatedOutline,
        notes: markdown,
        questions: quizSeeds,
      })
    } catch (error) {
      console.warn('Unable to generate notes or quiz seeds', error)
      setOutline(null)
      setNotesMarkdown('')
      setNoteQuestions([])
    }
    setIsLoading(false)
  }

  const handleSaveNotes = async () => {
    if (!notesMarkdown.trim()) {
      return
    }
    setIsSaving(true)
    saveNotesEntry({ topic: topic.trim() || 'Untitled topic', content: notesMarkdown })
    setIsSaving(false)
    setSaveStatus('saved')
    setTimeout(() => setSaveStatus(null), 3000)
  }

  return (
    <section className="card notes-card">
      <header className="card__header">
        <p className="eyebrow">Smart Notes</p>
        <h3>Topic explainer</h3>
      </header>
      <label className="field">
        <span>What are you learning?</span>
        <input
          type="text"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="Energy systems, protein folding, ..."
        />
      </label>
      <div className="notes-card__actions">
        <button type="button" className="btn" onClick={handleGenerate} disabled={isLoading}>
          {isLoading ? 'Generating...' : 'Generate summary'}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={handleSaveNotes}
          disabled={!outline || isSaving}
        >
          {isSaving ? 'Saving...' : 'Save notes'}
        </button>
        {saveStatus === 'saved' && <span className="notes-card__status">Saved to library</span>}
      </div>
      <div className="notes-card__output">
        {outline ? (
          <div className="notes-outline">
            <article className="notes-outline__summary">
              <p className="eyebrow">Overview</p>
              <h4>{outline.topic}</h4>
              <p>{outline.summary}</p>
              <div className="notes-pill-grid">
                {outline.outcomes.map((item) => (
                  <span key={item} className="notes-pill">
                    {item}
                  </span>
                ))}
              </div>
            </article>
            <div className="notes-outline__grid">
              {outline.pillars.map((pillar) => (
                <article key={pillar.title} className="notes-section">
                  <p className="notes-section__label">{pillar.title}</p>
                  <ul>
                    {pillar.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <article className="notes-example">
              <div>
                <p className="notes-section__label">{outline.practiceRoutine.title}</p>
                <p className="muted">{outline.practiceRoutine.scenario}</p>
              </div>
              <ol>
                {outline.practiceRoutine.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </article>
            <div className="notes-outline__grid notes-outline__grid--two">
              <article className="notes-hints">
                <p className="notes-section__label">Memory hooks</p>
                <ul>
                  {outline.retentionHooks.map((hook) => (
                    <li key={hook}>{hook}</li>
                  ))}
                </ul>
              </article>
              <article className="notes-checkpoints">
                <p className="notes-section__label">Self-check</p>
                <ul>
                  {outline.checkpoints.map((checkpoint) => (
                    <li key={checkpoint}>{checkpoint}</li>
                  ))}
                </ul>
              </article>
            </div>
            {noteQuestions.length > 0 && (
              <article className="notes-quiz">
                <div className="notes-quiz__header">
                  <p className="notes-section__label">Auto quiz seeds</p>
                  <p className="muted">Generated straight from these notes. Share or use them to drill the topic.</p>
                </div>
                <ol className="notes-quiz__list">
                  {noteQuestions.map((question, index) => (
                    <li key={question.id || question.prompt}>
                      <p className="notes-quiz__prompt">
                        Q{index + 1}. {question.prompt}
                      </p>
                      <ul className="notes-quiz__choices">
                        {question.choices.map((choice, choiceIndex) => (
                          <li
                            key={`${question.id || question.prompt}-${choice}`}
                            className={choiceIndex === question.answer ? 'notes-quiz__choice--correct' : ''}
                          >
                            {choice}
                          </li>
                        ))}
                      </ul>
                      {question.explanation && <p className="notes-quiz__explanation">{question.explanation}</p>}
                    </li>
                  ))}
                </ol>
              </article>
            )}
          </div>
        ) : (
          <p className="muted">Your AI outline will appear here.</p>
        )}
      </div>
    </section>
  )
}

export default NotesGenerator

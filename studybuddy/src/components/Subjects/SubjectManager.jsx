import { useMemo, useState } from 'react'
import {
  addSubject,
  addTopicToSubject,
  getSubjects,
  toggleTopicStatus,
} from '../../services/subjectService'

const initialSubjectForm = { name: '', goal: '' }

const SubjectManager = () => {
  const [subjects, setSubjects] = useState(() => getSubjects())
  const [subjectForm, setSubjectForm] = useState(initialSubjectForm)
  const [topicDrafts, setTopicDrafts] = useState({})

  const subjectCount = subjects.length

  const highlightCopy = useMemo(() => {
    if (!subjectCount) {
      return 'Start with one subject so you can pull the right tools per topic.'
    }
    return subjectCount < 3
      ? 'Add a couple more subjects to keep tracks separated.'
      : 'Great spread—use focus tags below to schedule your next reps.'
  }, [subjectCount])

  const handleSubjectChange = (event) => {
    const { name, value } = event.target
    setSubjectForm((current) => ({ ...current, [name]: value }))
  }

  const handleCreateSubject = (event) => {
    event.preventDefault()
    const updated = addSubject(subjectForm)
    setSubjects(updated)
    setSubjectForm(initialSubjectForm)
  }

  const handleTopicDraftChange = (subjectId, field, value) => {
    setTopicDrafts((drafts) => ({
      ...drafts,
      [subjectId]: { ...drafts[subjectId], [field]: value },
    }))
  }

  const handleAddTopic = (event, subjectId) => {
    event.preventDefault()
    const draft = topicDrafts[subjectId] || { title: '', materials: '' }
    const updated = addTopicToSubject(subjectId, draft)
    setSubjects(updated)
    setTopicDrafts((current) => ({ ...current, [subjectId]: { title: '', materials: '' } }))
  }

  const handleToggleTopic = (subjectId, topicId) => {
    const updated = toggleTopicStatus(subjectId, topicId)
    setSubjects(updated)
  }

  return (
    <section className="card subject-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Subject manager</p>
          <h3>Organize study materials</h3>
        </div>
        <p className="muted">{highlightCopy}</p>
      </header>

      <form className="subject-form" onSubmit={handleCreateSubject}>
        <label className="field">
          <span>Subject name</span>
          <input
            type="text"
            name="name"
            placeholder="Linear algebra, UX research, ..."
            value={subjectForm.name}
            onChange={handleSubjectChange}
            required
          />
        </label>
        <label className="field">
          <span>Outcome / purpose</span>
          <input
            type="text"
            name="goal"
            placeholder="Pass midterm, ship prototype, ..."
            value={subjectForm.goal}
            onChange={handleSubjectChange}
          />
        </label>
        <button type="submit" className="btn" disabled={!subjectForm.name.trim()}>
          Add subject
        </button>
      </form>

      <div className="subject-list">
        {subjects.length === 0 && (
          <p className="muted">No subjects yet. Create one to start grouping topics and resources.</p>
        )}
        {subjects.map((subject) => {
          const draft = topicDrafts[subject.id] || { title: '', materials: '' }
          return (
            <article key={subject.id} className="subject-panel">
              <div className="subject-panel__header">
                <div>
                  <p className="subject-panel__title">{subject.name}</p>
                  <p className="muted">{subject.goal}</p>
                </div>
                <span className="subject-panel__count">{subject.topics?.length || 0} topics</span>
              </div>
              <form className="topic-form" onSubmit={(event) => handleAddTopic(event, subject.id)}>
                <input
                  type="text"
                  placeholder="New topic"
                  value={draft.title || ''}
                  onChange={(event) => handleTopicDraftChange(subject.id, 'title', event.target.value)}
                  required
                />
                <input
                  type="text"
                  placeholder="Materials / link"
                  value={draft.materials || ''}
                  onChange={(event) => handleTopicDraftChange(subject.id, 'materials', event.target.value)}
                />
                <button type="submit" className="btn ghost" disabled={!draft.title?.trim()}>
                  Add topic
                </button>
              </form>
              <ul className="topic-list">
                {(subject.topics || []).map((topic) => (
                  <li key={topic.id} className={`topic-item ${topic.completed ? 'topic-item--done' : ''}`}>
                    <div>
                      <label className="topic-checkbox">
                        <input
                          type="checkbox"
                          checked={topic.completed}
                          onChange={() => handleToggleTopic(subject.id, topic.id)}
                        />
                        <span></span>
                      </label>
                      <div>
                        <p className="topic-item__title">{topic.title}</p>
                        {topic.materials && (
                          <p className="topic-item__materials">
                            {topic.materials.startsWith('http') ? (
                              <a href={topic.materials} target="_blank" rel="noreferrer">
                                Resource link
                              </a>
                            ) : (
                              topic.materials
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="topic-item__status">{topic.completed ? 'Ready for recap' : 'In progress'}</p>
                  </li>
                ))}
                {(!subject.topics || subject.topics.length === 0) && (
                  <li className="topic-item topic-item--empty">
                    <p className="muted">No topics yet. Add your first focus area above.</p>
                  </li>
                )}
              </ul>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default SubjectManager

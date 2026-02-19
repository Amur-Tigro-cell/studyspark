import { useEffect, useMemo, useState } from 'react'
import {
  GROUPS_EVENT,
  addGroup,
  addGroupNote,
  addGroupQuiz,
  addGroupThread,
  getGroups,
} from '../../services/studyGroupService'

const defaultGroupForm = { name: '', focus: '' }

const StudyGroupHub = () => {
  const [groups, setGroups] = useState(() => getGroups())
  const [groupForm, setGroupForm] = useState(defaultGroupForm)
  const [noteDrafts, setNoteDrafts] = useState({})
  const [discussionDrafts, setDiscussionDrafts] = useState({})
  const [quizDrafts, setQuizDrafts] = useState({})

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const listener = (event) => {
      if (event?.detail) {
        setGroups(event.detail)
        return
      }
      setGroups(getGroups())
    }
    window.addEventListener(GROUPS_EVENT, listener)
    return () => window.removeEventListener(GROUPS_EVENT, listener)
  }, [])

  const summary = useMemo(() => ({
    count: groups.length,
    notesShared: groups.reduce((total, group) => total + (group.notes?.length || 0), 0),
    quizzesPosted: groups.reduce((total, group) => total + (group.quizzes?.length || 0), 0),
  }), [groups])

  const handleGroupChange = (event) => {
    const { name, value } = event.target
    setGroupForm((current) => ({ ...current, [name]: value }))
  }

  const handleCreateGroup = (event) => {
    event.preventDefault()
    const updated = addGroup(groupForm)
    setGroups(updated)
    setGroupForm(defaultGroupForm)
  }

  const handleNoteChange = (groupId, value) => {
    setNoteDrafts((drafts) => ({ ...drafts, [groupId]: value }))
  }

  const handleDiscussionChange = (groupId, value) => {
    setDiscussionDrafts((drafts) => ({ ...drafts, [groupId]: value }))
  }

  const handleQuizDraft = (groupId, field, value) => {
    setQuizDrafts((drafts) => ({
      ...drafts,
      [groupId]: { ...drafts[groupId], [field]: value },
    }))
  }

  const handlePostNote = (event, groupId) => {
    event.preventDefault()
    const draft = noteDrafts[groupId]
    if (!draft?.trim()) return
    const updated = addGroupNote(groupId, draft)
    setGroups(updated)
    setNoteDrafts((current) => ({ ...current, [groupId]: '' }))
  }

  const handlePostDiscussion = (event, groupId) => {
    event.preventDefault()
    const draft = discussionDrafts[groupId]
    if (!draft?.trim()) return
    const updated = addGroupThread(groupId, draft)
    setGroups(updated)
    setDiscussionDrafts((current) => ({ ...current, [groupId]: '' }))
  }

  const handlePostQuiz = (event, groupId) => {
    event.preventDefault()
    const draft = quizDrafts[groupId] || { question: '', answer: '' }
    if (!draft.question?.trim()) return
    const updated = addGroupQuiz(groupId, draft)
    setGroups(updated)
    setQuizDrafts((current) => ({ ...current, [groupId]: { question: '', answer: '' } }))
  }

  return (
    <section className="card study-group-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Study groups</p>
          <h3>Share notes without the noise</h3>
        </div>
        <p className="muted">
          {summary.count ? `${summary.count} active circles · ${summary.notesShared} notes · ${summary.quizzesPosted} quizzes` : 'Create a small group and keep discussions focused.'}
        </p>
      </header>

      <form className="group-form" onSubmit={handleCreateGroup}>
        <label className="field">
          <span>Group name</span>
          <input
            type="text"
            name="name"
            placeholder="Neuro squad, Product critique pod, ..."
            value={groupForm.name}
            onChange={handleGroupChange}
            required
          />
        </label>
        <label className="field">
          <span>Shared goal</span>
          <input
            type="text"
            name="focus"
            placeholder="Finish chapter 4, prep whiteboard rounds, ..."
            value={groupForm.focus}
            onChange={handleGroupChange}
          />
        </label>
        <button type="submit" className="btn" disabled={!groupForm.name.trim()}>
          Create group
        </button>
      </form>

      <div className="group-list">
        {!groups.length && <p className="muted">No study crews yet. Spin one up to keep knowledge flowing.</p>}
        {groups.map((group) => {
          const quizDraft = quizDrafts[group.id] || { question: '', answer: '' }
          return (
            <article key={group.id} className="group-panel">
              <div className="group-panel__header">
                <div>
                  <p className="group-panel__title">{group.name}</p>
                  <p className="muted">{group.focus}</p>
                </div>
                <div className="group-panel__tags">
                  <span>{group.notes?.length || 0} notes</span>
                  <span>{group.discussions?.length || 0} threads</span>
                  <span>{group.quizzes?.length || 0} quizzes</span>
                </div>
              </div>

              <div className="group-layout">
                <section>
                  <p className="eyebrow">Shared notes</p>
                  <form className="micro-form" onSubmit={(event) => handlePostNote(event, group.id)}>
                    <input
                      type="text"
                      placeholder="Name: insight or resource link"
                      value={noteDrafts[group.id] || ''}
                      onChange={(event) => handleNoteChange(group.id, event.target.value)}
                    />
                    <button type="submit" className="btn ghost" disabled={!noteDrafts[group.id]?.trim()}>
                      Share
                    </button>
                  </form>
                  <ul className="note-list">
                    {(group.notes || []).map((note) => (
                      <li key={note.id}>
                        <p className="note-list__author">{note.author}</p>
                        <p className="note-list__content">{note.content}</p>
                      </li>
                    ))}
                    {(!group.notes || !group.notes.length) && <li className="muted">Nothing posted yet.</li>}
                  </ul>
                </section>

                <section>
                  <p className="eyebrow">Topic chat</p>
                  <form className="micro-form" onSubmit={(event) => handlePostDiscussion(event, group.id)}>
                    <input
                      type="text"
                      placeholder="Start a question or prompt"
                      value={discussionDrafts[group.id] || ''}
                      onChange={(event) => handleDiscussionChange(group.id, event.target.value)}
                    />
                    <button type="submit" className="btn ghost" disabled={!discussionDrafts[group.id]?.trim()}>
                      Post
                    </button>
                  </form>
                  <ul className="discussion-list">
                    {(group.discussions || []).map((thread) => (
                      <li key={thread.id}>{thread.message}</li>
                    ))}
                    {(!group.discussions || !group.discussions.length) && <li className="muted">Kick off the first question.</li>}
                  </ul>
                </section>

                <section>
                  <p className="eyebrow">Quiz each other</p>
                  <form className="micro-form" onSubmit={(event) => handlePostQuiz(event, group.id)}>
                    <input
                      type="text"
                      placeholder="Question"
                      value={quizDraft.question || ''}
                      onChange={(event) => handleQuizDraft(group.id, 'question', event.target.value)}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Answer (optional)"
                      value={quizDraft.answer || ''}
                      onChange={(event) => handleQuizDraft(group.id, 'answer', event.target.value)}
                    />
                    <button type="submit" className="btn ghost" disabled={!quizDraft.question?.trim()}>
                      Add quiz
                    </button>
                  </form>
                  <ul className="quiz-list">
                    {(group.quizzes || []).map((quiz) => (
                      <li key={quiz.id}>
                        <p className="quiz-question">{quiz.question}</p>
                        <p className="quiz-answer">{quiz.answer}</p>
                      </li>
                    ))}
                    {(!group.quizzes || !group.quizzes.length) && <li className="muted">Share a prompt for the team.</li>}
                  </ul>
                </section>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default StudyGroupHub

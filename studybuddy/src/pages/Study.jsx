import { memo, useCallback, useMemo, useState } from 'react'
import ExamPlanner from '../components/ExamPlanner/ExamPlanner'
import Flashcards from '../components/Flashcards/Flashcards'
import NotesGenerator from '../components/Notes/NotesGenerator'
import Quiz from '../components/Quiz/Quiz'
import StudySessions from '../components/StudySessions/StudySessions'
import SubjectManager from '../components/Subjects/SubjectManager'
import StudyGroupHub from '../components/StudyGroups/StudyGroupHub'
import TutorAssistant from '../components/Tutor/TutorAssistant'
import DailyGoalCard from '../components/DailyGoal/DailyGoalCard'

const Study = memo(() => {
  const [workspaceTopic, setWorkspaceTopic] = useState('')
  const [workspaceOutline, setWorkspaceOutline] = useState(null)
  const [workspaceTrigger, setWorkspaceTrigger] = useState(0)

  const handleTopicReady = useCallback(({ topic, outline }) => {
    if (!topic) return
    setWorkspaceTopic(topic)
    setWorkspaceOutline(outline || null)
    setWorkspaceTrigger((count) => count + 1)
  }, [])

  const quizProps = useMemo(
    () => ({ contextTopic: workspaceTopic, refreshToken: workspaceTrigger }),
    [workspaceTopic, workspaceTrigger],
  )

  return (
    <section className="page study-page">
      <header className="page__header">
        <div>
          <p className="eyebrow">Workspace</p>
          <h2>Focus tools</h2>
        </div>
        <p className="muted">
          Queue the topic you are learning, then cycle through notes, flashcards, and quizzes without losing context.
        </p>
      </header>
      <div className="study-grid">
        <NotesGenerator onTopicReady={handleTopicReady} />
        <Flashcards
          contextTopic={workspaceTopic}
          contextOutline={workspaceOutline}
          refreshToken={workspaceTrigger}
        />
        <Quiz {...quizProps} />
        <StudySessions />
        <DailyGoalCard variant="compact" />
        <ExamPlanner />
        <SubjectManager />
        <TutorAssistant />
      </div>
      <StudyGroupHub />
    </section>
  )
})

Study.displayName = 'Study'

export default Study

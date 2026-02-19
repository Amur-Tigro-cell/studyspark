import { useEffect, useMemo, useState } from 'react'
import { addExam, buildExamSchedule, EXAMS_EVENT, getExams } from '../../services/examPlannerService'

const defaultForm = {
  subject: '',
  examDate: '',
  hoursPerDay: 2,
  topics: '',
}

const formatFullDate = (value) => {
  if (!value) return 'TBD'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return 'TBD'
  return parsed.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })
}

const ExamPlanner = () => {
  const [form, setForm] = useState(defaultForm)
  const [exams, setExams] = useState(() => getExams())

  useEffect(() => {
    const handler = () => setExams(getExams())
    window.addEventListener(EXAMS_EVENT, handler)
    return () => window.removeEventListener(EXAMS_EVENT, handler)
  }, [])

  const scheduledExams = useMemo(
    () =>
      exams.map((exam) => ({
        ...exam,
        schedule: buildExamSchedule(exam),
      })),
    [exams],
  )

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const next = addExam(form)
    setExams(next)
    setForm(defaultForm)
  }

  return (
    <section className="card exam-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">Exam planner</p>
          <h3>Timebox every exam</h3>
        </div>
        <p className="muted">
          Input the exam date and daily availability to generate block-by-block prep suggestions you can follow right away.
        </p>
      </header>
      <form className="exam-form" onSubmit={handleSubmit}>
        <label className="field">
          Subject or exam name
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="Linear Algebra Final"
            required
          />
        </label>
        <div className="exam-form__row">
          <label className="field">
            Exam date
            <input type="date" name="examDate" value={form.examDate} onChange={handleChange} required />
          </label>
          <label className="field">
            Hours available / day
            <input
              type="number"
              name="hoursPerDay"
              min="1"
              max="10"
              value={form.hoursPerDay}
              onChange={handleChange}
              required
            />
          </label>
        </div>
        <label className="field">
          Focus topics (comma separated)
          <textarea
            name="topics"
            value={form.topics}
            onChange={handleChange}
            placeholder="Matrices, Determinants, Eigenvalues, Practice papers"
          />
        </label>
        <button type="submit" className="btn">
          Generate schedule
        </button>
      </form>
      <div className="exam-list">
        <div className="exam-list__header">
          <p className="eyebrow">Upcoming focuses</p>
          <span className="tag tag--exam">{scheduledExams.length} exams tracked</span>
        </div>
        {scheduledExams.length === 0 ? (
          <div className="exam-empty">
            <h4>Plan your first exam</h4>
            <p className="muted">Scheduling study blocks unlocks smarter reminders and keeps the dashboard accountable.</p>
          </div>
        ) : (
          <ul className="exam-panels">
            {scheduledExams.map((exam) => (
              <li key={exam.id} className="exam-panel">
                <div className="exam-panel__meta">
                  <div>
                    <p className="exam-panel__title">{exam.subject}</p>
                    <p className="exam-panel__date">{formatFullDate(exam.examDate)}</p>
                  </div>
                  <div className="exam-panel__stats">
                    <div>
                      <p className="muted">Days left</p>
                      <strong>{exam.schedule.daysUntil}</strong>
                    </div>
                    <div>
                      <p className="muted">Daily focus</p>
                      <strong>{exam.schedule.dailyHours}h</strong>
                    </div>
                    <div>
                      <p className="muted">Total runway</p>
                      <strong>{exam.schedule.totalHours}h</strong>
                    </div>
                  </div>
                </div>
                <div className="exam-plan">
                  {exam.schedule.plan.map((block, index) => (
                    <article key={`${exam.id}-${block.day}-${block.focus}`} className="exam-plan__block">
                      <div>
                        <p className="exam-plan__day">Day {index + 1}</p>
                        <p className="exam-plan__date">{block.day}</p>
                      </div>
                      <div>
                        <p className="exam-plan__focus">{block.focus}</p>
                        <p className="exam-plan__hours">{block.hours}h focus</p>
                      </div>
                      <p className="exam-plan__reminder">{block.reminder}</p>
                    </article>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default ExamPlanner

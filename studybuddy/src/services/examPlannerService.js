const STORAGE_KEY = 'studybuddy.exams.v1'
export const EXAMS_EVENT = 'studybuddy:exams-updated'

const isBrowser = typeof window !== 'undefined'
const DAY_MS = 24 * 60 * 60 * 1000

const emitUpdate = (payload) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(EXAMS_EVENT, { detail: payload }))
}

const generateId = () =>
  (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const readStore = () => {
  if (!isBrowser) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse exams store', error)
    return []
  }
}

const persist = (exams) => {
  if (!isBrowser) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(exams))
  emitUpdate(exams)
}

export const getExams = () => readStore()

export const addExam = ({ subject, examDate, hoursPerDay, topics }) => {
  const subjectName = subject?.trim()
  if (!subjectName) {
    return getExams()
  }

  const parsedDate = examDate ? new Date(examDate) : null
  const dateIso = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null
  const hours = Math.max(1, Number(hoursPerDay) || 1)
  const topicList = (topics || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const entry = {
    id: generateId(),
    subject: subjectName,
    examDate: dateIso,
    hoursPerDay: hours,
    topics: topicList,
    createdAt: new Date().toISOString(),
  }

  const next = [entry, ...readStore()].slice(0, 10)
  persist(next)
  return next
}

const formatDateLabel = (date) =>
  date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })

export const buildExamSchedule = (exam) => {
  const today = new Date()
  const examDate = exam.examDate ? new Date(exam.examDate) : null
  const fallbackTime = today.getTime() + DAY_MS
  const validExamTime = examDate && !Number.isNaN(examDate.getTime()) ? examDate.getTime() : fallbackTime
  const diffDays = Math.max(1, Math.ceil((validExamTime - today.getTime()) / DAY_MS))
  const studyBlocks = Math.min(diffDays, 7)
  const totalHours = diffDays * exam.hoursPerDay
  const topics =
    exam.topics && exam.topics.length
      ? exam.topics
      : ['Core theory', 'Worked examples', 'Practice test', 'Error review']

  const plan = []
  for (let index = 0; index < studyBlocks; index += 1) {
    const dayDate = new Date(today.getTime() + index * DAY_MS)
    const topic = topics[index % topics.length]
    plan.push({
      day: formatDateLabel(dayDate),
      focus: topic,
      hours: exam.hoursPerDay,
      reminder:
        index === studyBlocks - 1
          ? 'Finalize cheat sheet and simulate exam timing.'
          : 'Log a session after this block to keep metrics fresh.',
    })
  }

  return {
    daysUntil: diffDays,
    totalHours,
    plan,
    dailyHours: exam.hoursPerDay,
    targetDateLabel: formatDateLabel(new Date(validExamTime)),
  }
}

const STORAGE_KEY = 'studybuddy.subjects.v1'

const isBrowser = typeof window !== 'undefined'

const generateId = () =>
  (isBrowser && typeof window.crypto !== 'undefined' && window.crypto.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)

const readStore = () => {
  if (!isBrowser) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse subjects store', error)
    return []
  }
}

const persist = (subjects) => {
  if (!isBrowser) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects))
}

export const getSubjects = () => readStore()

export const addSubject = ({ name, goal }) => {
  const subjectName = name?.trim()
  if (!subjectName) {
    return getSubjects()
  }
  const entry = {
    id: generateId(),
    name: subjectName,
    goal: goal?.trim() || 'Clarify your focus for this subject.',
    createdAt: new Date().toISOString(),
    topics: [],
  }
  const next = [entry, ...readStore()].slice(0, 20)
  persist(next)
  return next
}

export const addTopicToSubject = (subjectId, { title, materials }) => {
  const topicTitle = title?.trim()
  if (!subjectId || !topicTitle) {
    return readStore()
  }

  const subjects = readStore()
  const next = subjects.map((subject) => {
    if (subject.id !== subjectId) return subject
    const topic = {
      id: generateId(),
      title: topicTitle,
      materials: materials?.trim() || '',
      completed: false,
      createdAt: new Date().toISOString(),
    }
    return { ...subject, topics: [topic, ...(subject.topics || [])].slice(0, 50) }
  })
  persist(next)
  return next
}

export const toggleTopicStatus = (subjectId, topicId) => {
  if (!subjectId || !topicId) {
    return readStore()
  }
  const subjects = readStore()
  const next = subjects.map((subject) => {
    if (subject.id !== subjectId) return subject
    const topics = (subject.topics || []).map((topic) =>
      topic.id === topicId ? { ...topic, completed: !topic.completed } : topic,
    )
    return { ...subject, topics }
  })
  persist(next)
  return next
}

export const clearSubjects = () => {
  if (!isBrowser) return []
  window.localStorage.removeItem(STORAGE_KEY)
  return []
}

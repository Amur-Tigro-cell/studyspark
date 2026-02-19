const STORAGE_KEY = 'studybuddy.groups.v1'
const GROUP_EVENT = 'studybuddy:groups-updated'

const isBrowser = typeof window !== 'undefined'

const emitUpdate = (payload) => {
  if (!isBrowser || typeof window.dispatchEvent !== 'function') return
  window.dispatchEvent(new CustomEvent(GROUP_EVENT, { detail: payload }))
}

const newId = () =>
  (isBrowser && window.crypto?.randomUUID?.()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const safeRead = () => {
  if (!isBrowser) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('Unable to parse study groups store', error)
    return []
  }
}

const persist = (groups) => {
  if (!isBrowser) return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups))
}

export const getGroups = () => safeRead()

export const addGroup = ({ name, focus }) => {
  const groupName = name?.trim()
  if (!groupName) {
    return getGroups()
  }
  const entry = {
    id: newId(),
    name: groupName,
    focus: focus?.trim() || 'Shared curiosity, defined by you.',
    createdAt: new Date().toISOString(),
    notes: [],
    discussions: [],
    quizzes: [],
  }
  const next = [entry, ...safeRead()].slice(0, 10)
  persist(next)
  emitUpdate(next)
  return next
}

export const addGroupNote = (groupId, note) => {
  if (!groupId || !note?.trim()) {
    return safeRead()
  }
  const groups = safeRead()
  const next = groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          notes: [
            {
              id: newId(),
              author: note.split(':')[0]?.trim() || 'Anonymous',
              content: note.trim(),
              createdAt: new Date().toISOString(),
            },
            ...(group.notes || []),
          ].slice(0, 25),
        }
      : group,
  )
  persist(next)
  emitUpdate(next)
  return next
}

export const addGroupThread = (groupId, message) => {
  if (!groupId || !message?.trim()) {
    return safeRead()
  }
  const groups = safeRead()
  const next = groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          discussions: [
            {
              id: newId(),
              message: message.trim(),
              createdAt: new Date().toISOString(),
            },
            ...(group.discussions || []),
          ].slice(0, 50),
        }
      : group,
  )
  persist(next)
  emitUpdate(next)
  return next
}

export const addGroupQuiz = (groupId, { question, answer }) => {
  if (!groupId || !question?.trim()) {
    return safeRead()
  }
  const groups = safeRead()
  const next = groups.map((group) =>
    group.id === groupId
      ? {
          ...group,
          quizzes: [
            {
              id: newId(),
              question: question.trim(),
              answer: answer?.trim() || 'Share answer live during your session.',
            },
            ...(group.quizzes || []),
          ].slice(0, 20),
        }
      : group,
  )
  persist(next)
  emitUpdate(next)
  return next
}

export const GROUPS_EVENT = GROUP_EVENT

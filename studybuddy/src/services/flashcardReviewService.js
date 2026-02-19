const STORAGE_KEY = 'studybuddy.flashcardReview.v1'
const MINUTE = 60 * 1000
const WEEK_IN_MINUTES = 7 * 24 * 60
const EASY_DEFAULT = 60
const HARD_INTERVAL = 15

const isBrowser = typeof window !== 'undefined'

const now = () => Date.now()

const normalizeTopic = (topic) => topic?.trim().toLowerCase() || 'general'

export const buildFlashcardKey = (topic, card) => {
  const topicKey = normalizeTopic(topic)
  const front = card?.front?.trim() || ''
  const back = card?.back?.trim() || ''
  return `${topicKey}::${front}::${back}`
}

const safeRead = () => {
  if (!isBrowser) return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch (error) {
    console.warn('Unable to parse flashcard review state', error)
    return {}
  }
}

const persist = (payload) => {
  if (!isBrowser) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch (error) {
    console.warn('Unable to persist flashcard review state', error)
  }
}

const ensureTopicState = (state, topicKey) => {
  if (!state[topicKey]) {
    state[topicKey] = { cards: {}, updatedAt: now() }
    return state[topicKey]
  }
  return state[topicKey]
}

const seedCardState = (cardKey, card, existing) => ({
  id: cardKey,
  front: card.front,
  back: card.back,
  rating: existing?.rating ?? null,
  intervalMinutes: existing?.intervalMinutes ?? 0,
  lastReviewed: existing?.lastReviewed ?? null,
  totalReviews: existing?.totalReviews ?? 0,
  dueAt: existing?.dueAt ?? now(),
})

const computeNextInterval = (previous, rating) => {
  if (rating === 'hard') {
    return HARD_INTERVAL
  }
  if (rating === 'easy') {
    const base = previous && previous >= EASY_DEFAULT ? previous : EASY_DEFAULT
    return Math.min(Math.round(base * 1.8), WEEK_IN_MINUTES)
  }
  return previous || HARD_INTERVAL
}

export const syncFlashcardDeck = ({ topic, cards }) => {
  const trimmedTopic = topic?.trim()
  if (!trimmedTopic || !cards?.length) {
    return {}
  }
  const state = safeRead()
  const topicKey = normalizeTopic(trimmedTopic)
  const topicState = ensureTopicState(state, topicKey)
  cards.forEach((card) => {
    const cardKey = buildFlashcardKey(trimmedTopic, card)
    const existing = topicState.cards[cardKey]
    topicState.cards[cardKey] = seedCardState(cardKey, card, existing)
  })
  topicState.updatedAt = now()
  state[topicKey] = topicState
  persist(state)
  return topicState.cards
}

export const recordFlashcardReview = ({ topic, card, rating }) => {
  const trimmedTopic = topic?.trim()
  if (!trimmedTopic || !card) {
    return null
  }
  const state = safeRead()
  const topicKey = normalizeTopic(trimmedTopic)
  const topicState = ensureTopicState(state, topicKey)
  const cardKey = buildFlashcardKey(trimmedTopic, card)
  const existing = topicState.cards[cardKey]
  const hydrated = seedCardState(cardKey, card, existing)
  const nextInterval = computeNextInterval(hydrated.intervalMinutes, rating)
  const reviewedAt = now()
  const updated = {
    ...hydrated,
    rating,
    intervalMinutes: nextInterval,
    lastReviewed: reviewedAt,
    totalReviews: (hydrated.totalReviews || 0) + 1,
    dueAt: reviewedAt + nextInterval * MINUTE,
  }
  topicState.cards[cardKey] = updated
  topicState.updatedAt = reviewedAt
  state[topicKey] = topicState
  persist(state)
  return updated
}

export const getTopicDeckSnapshot = (topic) => {
  const trimmedTopic = topic?.trim()
  if (!trimmedTopic) return {}
  const state = safeRead()
  const topicKey = normalizeTopic(trimmedTopic)
  return state[topicKey]?.cards || {}
}

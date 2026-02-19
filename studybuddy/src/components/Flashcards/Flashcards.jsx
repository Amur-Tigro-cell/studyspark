import { useEffect, useRef, useState } from 'react'
import { generateFlashcards } from '../../services/aiService'
import {
  buildFlashcardKey,
  recordFlashcardReview,
  syncFlashcardDeck,
} from '../../services/flashcardReviewService'

const buildRatingsMap = (cards, topic, snapshot) => {
  if (!cards?.length) return {}
  return cards.reduce((acc, card, index) => {
    const key = buildFlashcardKey(topic, card)
    const rating = snapshot?.[key]?.rating
    if (rating) {
      acc[index] = rating
    }
    return acc
  }, {})
}

const buildSequenceFromSnapshot = (cards, topic, snapshot) => {
  if (!cards?.length) return []
  return cards
    .map((card, index) => {
      const key = buildFlashcardKey(topic, card)
      const dueAt = snapshot?.[key]?.dueAt || 0
      const reviewed = snapshot?.[key]?.lastReviewed || 0
      return { index, dueAt, reviewed }
    })
    .sort((a, b) => {
      if (a.dueAt === b.dueAt) {
        return a.reviewed - b.reviewed
      }
      return a.dueAt - b.dueAt
    })
    .map((entry) => entry.index)
}

const Flashcards = ({ contextTopic, contextOutline, refreshToken }) => {
  const [topic, setTopic] = useState('Cognitive Biases')
  const [cards, setCards] = useState([])
  const [reviewSequence, setReviewSequence] = useState([])
  const [activeStep, setActiveStep] = useState(0)
  const [ratings, setRatings] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [deckState, setDeckState] = useState({})
  const outlineRef = useRef(null)

  const loadCards = async (nextTopic = topic, outlineSeed = outlineRef.current) => {
    const trimmed = nextTopic?.trim()
    if (!trimmed) {
      return
    }

    setIsLoading(true)
    try {
      const nextCards = await generateFlashcards(trimmed, outlineSeed)
      const snapshot = syncFlashcardDeck({ topic: trimmed, cards: nextCards })
      setCards(nextCards)
      setDeckState(snapshot)
      setReviewSequence(buildSequenceFromSnapshot(nextCards, trimmed, snapshot))
      setActiveStep(0)
      setRatings(buildRatingsMap(nextCards, trimmed, snapshot))
      setTopic(trimmed)
    } catch (error) {
      console.warn('Unable to load flashcards', error)
      setCards([])
      setDeckState({})
      setReviewSequence([])
      setRatings({})
    }
    setIsLoading(false)
  }

  useEffect(() => {
    loadCards()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    outlineRef.current = contextOutline || null
  }, [contextOutline])

  useEffect(() => {
    if (!contextTopic) return
    loadCards(contextTopic, contextOutline)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextTopic, contextOutline, refreshToken])

  useEffect(() => {
    if (!reviewSequence.length) {
      setActiveStep(0)
      return
    }
    setActiveStep((step) => Math.min(step, reviewSequence.length - 1))
  }, [reviewSequence])

  const currentCardIndex =
    reviewSequence.length && reviewSequence[activeStep] !== undefined
      ? reviewSequence[activeStep]
      : 0
  const activeCard = cards[currentCardIndex]
  const currentDifficulty = ratings[currentCardIndex]
  const sequenceLength = reviewSequence.length

  const handlePrev = () => {
    if (!sequenceLength) return
    setActiveStep((step) => (step === 0 ? step : step - 1))
  }

  const handleNext = () => {
    if (!sequenceLength) return
    setActiveStep((step) => (step >= sequenceLength - 1 ? step : step + 1))
  }

  const handleMarkDifficulty = (level) => {
    if (!cards.length || !activeCard) return
    const cardIndex = currentCardIndex
    const currentLabel = ratings[cardIndex]
    if (currentLabel === level) {
      return
    }

    setRatings((state) => ({ ...state, [cardIndex]: level }))
    const reviewSnapshot = recordFlashcardReview({ topic, card: activeCard, rating: level })
    if (reviewSnapshot?.id) {
      setDeckState((state) => ({ ...state, [reviewSnapshot.id]: reviewSnapshot }))
    }

    if (level === 'hard') {
      setReviewSequence((sequence) => {
        if (!sequence.length) {
          return [cardIndex]
        }
        const insertAt = Math.min(activeStep + 2, sequence.length)
        const nextSequence = [...sequence]
        nextSequence.splice(insertAt, 0, cardIndex)
        return nextSequence
      })
      return
    }

    if (level === 'easy') {
      setReviewSequence((sequence) => {
        if (!sequence.length) {
          return [cardIndex]
        }
        let removed = false
        const nextSequence = sequence.filter((value, index) => {
          if (index <= activeStep) {
            return true
          }
          if (!removed && value === cardIndex) {
            removed = true
            return false
          }
          return true
        })
        return nextSequence.length ? nextSequence : [cardIndex]
      })
    }
  }

  return (
    <section className="card flashcards-card">
      <header className="card__header">
        <p className="eyebrow">Flashcards</p>
        <h3>Rapid recall</h3>
      </header>
      <label className="field">
        <span>Topic focus</span>
        <input
          type="text"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="Organic chemistry, governance, ..."
        />
      </label>
      <div className="flashcards-card__body">
        <div className="flashcard">
          {isLoading && <p className="muted">Generating flashcards...</p>}
          {!isLoading && activeCard && (
            <>
              <p className="flashcard__label">Prompt</p>
              <h4>{activeCard.front}</h4>
              <p className="flashcard__label">Answer</p>
              <p className="muted">{activeCard.back}</p>
              <p className={`difficulty-chip ${currentDifficulty === 'hard' ? 'hard' : currentDifficulty === 'easy' ? 'easy' : ''}`}>
                {currentDifficulty === 'hard' && 'Flagged as Hard • will repeat soon'}
                {currentDifficulty === 'easy' && 'Marked Easy • shows less often'}
                {!currentDifficulty && 'Tag this card to tune your review loop'}
              </p>
              <div className="difficulty-controls">
                <button
                  type="button"
                  className={`difficulty-btn ${currentDifficulty === 'easy' ? 'active' : ''}`}
                  onClick={() => handleMarkDifficulty('easy')}
                  disabled={!cards.length}
                >
                  Mark Easy
                </button>
                <button
                  type="button"
                  className={`difficulty-btn hard ${currentDifficulty === 'hard' ? 'active' : ''}`}
                  onClick={() => handleMarkDifficulty('hard')}
                  disabled={!cards.length}
                >
                  Mark Hard
                </button>
              </div>
            </>
          )}
          {!isLoading && !activeCard && <p className="muted">Add a topic to see cards.</p>}
        </div>
        <div className="flashcards-card__controls">
          <span>
            {sequenceLength ? activeStep + 1 : 0}/{sequenceLength || cards.length || 0}
            {cards.length ? ` • ${cards.length} unique` : ''}
          </span>
          <div className="control-buttons">
            <button type="button" className="btn ghost" onClick={handlePrev} disabled={activeStep === 0}>
              Prev
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={handleNext}
              disabled={!sequenceLength || activeStep >= sequenceLength - 1}
            >
              Next
            </button>
            <button type="button" className="btn" onClick={loadCards} disabled={isLoading}>
              {isLoading ? 'Refreshing...' : 'Refresh set'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Flashcards

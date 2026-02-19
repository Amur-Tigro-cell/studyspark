import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { generateQuiz } from '../../services/aiService'
import { awardQuizXp } from '../../services/xpService'

const Quiz = ({ contextTopic, refreshToken }) => {
  const [topic, setTopic] = useState('Spaced Repetition')
  const [question, setQuestion] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [xpToast, setXpToast] = useState(null)
  const toastTimerRef = useRef(null)

  useEffect(() => () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
  }, [])

  const loadQuestion = async (nextTopic = topic) => {
    const trimmed = nextTopic?.trim()
    if (!trimmed) {
      return
    }

    setIsLoading(true)
    const nextQuestion = await generateQuiz(trimmed)
    setQuestion(nextQuestion)
    setSelectedIndex(null)
    setFeedback(null)
    setTopic(trimmed)
    setIsLoading(false)
  }

  useEffect(() => {
    loadQuestion()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!contextTopic) return
    loadQuestion(contextTopic)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextTopic, refreshToken])

  const isCorrect = selectedIndex !== null && question && selectedIndex === question.answer

  const buildFeedback = (answerIndex) => {
    if (!question) return null
    const correctAnswerText = question.choices[question.answer]
    const answeredCorrectly = answerIndex === question.answer
    const explanation = question.explanation || 'Focus on the cues highlighted above.'
    const selectedAnswerText = question.choices[answerIndex]

    return {
      scoreLabel: `${answeredCorrectly ? 1 : 0} / 1`,
      answeredCorrectly,
      summary: answeredCorrectly
        ? 'Perfect! Momentum is on your side—queue another prompt while the concept is sharp.'
        : 'Close! Anchor on the decision cues in the explanation and try again shortly.',
      correctAnswers: [
        {
          text: correctAnswerText,
          rationale: explanation,
        },
      ],
      mistakes: answeredCorrectly
        ? []
        : [
            {
              text: selectedAnswerText,
              rationale: 'This choice misses the critical condition described in the explanation above.',
            },
          ],
      suggestions: answeredCorrectly
        ? [
            'Log this mastery quiz and pick a harder prompt to stretch recall.',
            'Summarize why the correct option works in your notes to reinforce the cue.',
          ]
        : [
            'Rewrite the explanation in your own words and highlight the deciding cues.',
            `Create or update a flashcard that contrasts "${selectedAnswerText}" with "${correctAnswerText}".`,
            'Re-run the quiz in 10 minutes to make the correction stick.',
          ],
    }
  }

  const pushXpToast = (award, answeredCorrectly) => {
    if (!award || !award.awardedXp) return
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    setXpToast({
      amount: award.awardedXp,
      leveledUp: award.leveledUp,
      message: answeredCorrectly ? 'Mastery bonus unlocked.' : 'Correction logged—keep climbing.',
    })
    toastTimerRef.current = setTimeout(() => {
      setXpToast(null)
      toastTimerRef.current = null
    }, 3500)
  }

  const handleChoice = (index) => {
    if (selectedIndex !== null) {
      return
    }
    setSelectedIndex(index)
    setFeedback(buildFeedback(index))
    const answeredCorrectly = question && index === question.answer
    const award = awardQuizXp({ correct: answeredCorrectly, topic })
    pushXpToast(award, answeredCorrectly)
  }

  return (
    <section className="card quiz-card">
      <header className="card__header">
        <p className="eyebrow">Micro Quiz</p>
        <h3>Check your mastery</h3>
      </header>
      <label className="field">
        <span>Topic</span>
        <input
          type="text"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="Learning models, supply chain, ..."
        />
      </label>
      <button type="button" className="btn" onClick={loadQuestion} disabled={isLoading}>
        {isLoading ? 'Fetching question...' : 'New question'}
      </button>
      <AnimatePresence>
        {xpToast && (
          <motion.div
            key={`${xpToast.amount}-${xpToast.leveledUp}-${xpToast.message}`}
            className={`xp-toast ${xpToast.leveledUp ? 'xp-toast--level-up' : ''}`}
            initial={{ scale: 0.6, opacity: 0, y: 24, filter: 'blur(6px)', boxShadow: '0 0 0 rgba(0,0,0,0)' }}
            animate={{
              scale: 1,
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              boxShadow: xpToast.leveledUp
                ? '0 18px 55px rgba(129, 76, 255, 0.45)'
                : '0 12px 35px rgba(0, 0, 0, 0.25)',
            }}
            exit={{ opacity: 0, y: -20, scale: 0.85, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
          >
            <strong>+{xpToast.amount} XP</strong>
            <span>{xpToast.leveledUp ? 'Level up! Quiz mastery rewarded.' : xpToast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="quiz-card__body">
        {isLoading && <p className="muted">Calibrating difficulty...</p>}
        {!isLoading && question && (
          <>
            <p className="eyebrow">Scenario</p>
            <h4>{question.prompt}</h4>
            <div className="quiz-card__choices">
              {question.choices.map((choice, index) => {
                const isSelected = index === selectedIndex
                const isAnswer = question.answer === index
                let stateClass = ''

                if (selectedIndex !== null) {
                  if (isAnswer) stateClass = 'correct'
                  else if (isSelected) stateClass = 'incorrect'
                }

                return (
                  <button
                    key={choice}
                    type="button"
                    className={`quiz-choice ${stateClass} ${isSelected ? 'active' : ''}`.trim()}
                    onClick={() => handleChoice(index)}
                    disabled={selectedIndex !== null}
                  >
                    {choice}
                  </button>
                )
              })}
            </div>
            {selectedIndex !== null && (
              <div className={isCorrect ? 'quiz-feedback success' : 'quiz-feedback warning'}>
                <p>{isCorrect ? 'Nice work! Keep the streak alive.' : 'Close! Revisit the concept and try again.'}</p>
                <p className="muted">{question.explanation}</p>
              </div>
            )}
            {feedback && (
              <div className="quiz-summary">
                <div>
                  <p className="quiz-summary__label">Score</p>
                  <p className="quiz-summary__value">{feedback.scoreLabel}</p>
                  <p className="muted">{feedback.summary}</p>
                </div>
                <div>
                  <p className="quiz-summary__label">Correct answer</p>
                  <ul>
                    {feedback.correctAnswers.map((item) => (
                      <li key={item.text}>
                        <strong>{item.text}</strong>
                        <p className="muted">{item.rationale}</p>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="quiz-summary__label">Mistakes</p>
                  {feedback.mistakes.length ? (
                    <ul>
                      {feedback.mistakes.map((item) => (
                        <li key={item.text}>
                          <strong>{item.text}</strong>
                          <p className="muted">{item.rationale}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No mistakes logged. Keep raising the difficulty.</p>
                  )}
                </div>
                <div>
                  <p className="quiz-summary__label">Improvement plan</p>
                  <ul>
                    {feedback.suggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default Quiz

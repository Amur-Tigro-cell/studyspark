import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'

const FOCUS_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60
const TIMER_SPRING = { type: 'spring', stiffness: 200, damping: 20 }

const formatTime = (totalSeconds) => {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const FocusMode = () => {
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)

  useEffect(() => {
    if (!isRunning) return undefined

    const tick = setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          return 0
        }
        return remaining - 1
      })
    }, 1000)

    return () => clearInterval(tick)
  }, [isRunning])

  useEffect(() => {
    if (secondsLeft === 0 && isRunning) {
      setIsRunning(false)
    }
  }, [secondsLeft, isRunning])

  const timerLabel = useMemo(() => (isBreak ? 'Recovery break' : 'Focus sprint'), [isBreak])
  const timerSubtitle = useMemo(
    () => (isBreak ? 'Use this quick break to reset your mind.' : 'Stay in the flow for this deep work block.'),
    [isBreak],
  )

  const handleStartPause = useCallback(() => {
    if (secondsLeft === 0) {
      setSecondsLeft(isBreak ? BREAK_SECONDS : FOCUS_SECONDS)
    }
    setIsRunning((running) => !running)
  }, [secondsLeft, isBreak])

  const handleReset = useCallback(() => {
    setSecondsLeft(isBreak ? BREAK_SECONDS : FOCUS_SECONDS)
    setIsRunning(false)
  }, [isBreak])

  const handleModeToggle = useCallback(() => {
    setIsBreak((current) => {
      const nextIsBreak = !current
      setSecondsLeft(nextIsBreak ? BREAK_SECONDS : FOCUS_SECONDS)
      setIsRunning(false)
      return nextIsBreak
    })
  }, [])

  return (
    <section className="focus-mode">
      <div className="focus-mode__container">
        <motion.div
          className="focus-mode__timer"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ ...TIMER_SPRING, repeat: Infinity, repeatType: 'mirror' }}
        >
          {formatTime(secondsLeft)}
        </motion.div>
        <div>
          <p className="focus-mode__title">{timerLabel}</p>
          <p className="focus-mode__subtitle">{timerSubtitle}</p>
        </div>
        <div className="focus-mode__controls">
          <button type="button" className="btn" onClick={handleStartPause}>
            {isRunning ? 'Pause' : 'Start'}
          </button>
          <button type="button" className="btn ghost" onClick={handleReset}>
            Reset
          </button>
          <button type="button" className="btn ghost" onClick={handleModeToggle}>
            {isBreak ? 'Back to focus' : 'Quick break'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default FocusMode

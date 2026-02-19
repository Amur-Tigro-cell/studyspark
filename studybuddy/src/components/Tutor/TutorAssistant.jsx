import { useEffect, useState } from 'react'
import { askTutor } from '../../services/aiService'
import { isSpeechSupported, speakTutorResponse, stopSpeech } from '../../services/speechService'

const MODE_LABELS = {
  step: 'Step-by-step guide',
  analogy: 'Analogy builder',
  debug: 'Debug checklist',
}

const TutorAssistant = () => {
  const [question, setQuestion] = useState('Explain gradient descent like I am 15')
  const [context, setContext] = useState('Intro to machine learning project')
  const [response, setResponse] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState('step')
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [speechStatus, setSpeechStatus] = useState('idle')
  const [speechError, setSpeechError] = useState(null)
  const speechAvailable = isSpeechSupported()

  useEffect(() => () => stopSpeech(), [])

  useEffect(() => {
    stopSpeech()
    setSpeechStatus('idle')
  }, [response?.question])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!question.trim()) {
      return
    }
    setIsLoading(true)
    const tutorResponse = await askTutor({ question, context, mode })
    setResponse(tutorResponse)
    setActiveStepIndex(0)
    setIsLoading(false)
  }

  const stepCount = response?.steps?.length || 0
  const safeStepIndex = stepCount ? Math.min(activeStepIndex, stepCount - 1) : 0
  const activeStep = stepCount ? response.steps[safeStepIndex] : null
  const modeLabel = response?.mode ? MODE_LABELS[response.mode] || MODE_LABELS.step : MODE_LABELS[mode]

  const handleStepAdvance = (direction) => {
    if (!stepCount) return
    setActiveStepIndex((index) => {
      if (direction === 'prev') {
        return index <= 0 ? 0 : index - 1
      }
      if (direction === 'next') {
        return index >= stepCount - 1 ? stepCount - 1 : index + 1
      }
      return index
    })
  }

  const handleVoiceToggle = async () => {
    if (!response) return
    if (!speechAvailable) {
      setSpeechError('Speech playback is not supported in this browser.')
      return
    }
    if (speechStatus === 'playing') {
      stopSpeech()
      setSpeechStatus('idle')
      return
    }
    setSpeechError(null)
    setSpeechStatus('playing')
    try {
      await speakTutorResponse(response)
    } catch (error) {
      setSpeechError(error?.message || 'Unable to play explanation.')
    } finally {
      setSpeechStatus('idle')
    }
  }

  return (
    <section className="card tutor-card">
      <header className="card__header">
        <div>
          <p className="eyebrow">AI tutor</p>
          <h3>Ask anything, get the steps</h3>
        </div>
        <p className="muted">Use plain questions. The tutor always responds with a calm, step-by-step breakdown.</p>
      </header>
      <form className="tutor-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Your question</span>
          <textarea
            rows={3}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="How do binary search trees stay balanced?"
          />
        </label>
        <label className="field">
          <span>Context (optional)</span>
          <input
            type="text"
            value={context}
            onChange={(event) => setContext(event.target.value)}
            placeholder="Exam, project, or scenario"
          />
        </label>
        <label className="field field--inline">
          <span>Mode</span>
          <select value={mode} onChange={(event) => setMode(event.target.value)}>
            <option value="step">Step-by-step</option>
            <option value="analogy">Analogy first</option>
            <option value="debug">Debug checklist</option>
          </select>
        </label>
        <button type="submit" className="btn" disabled={isLoading || !question.trim()}>
          {isLoading ? 'Thinking...' : 'Ask tutor'}
        </button>
      </form>
      <div className="tutor-response">
        {!response && <p className="muted">Responses will appear here. Ask a question to get guidance.</p>}
        {response && (
          <>
            <div className="tutor-response__intro">
              <p className="eyebrow">Tutor response</p>
              <h4>{response.question}</h4>
              <p className="muted">Context: {response.context}</p>
              <p className="tutor-mode-pill">{modeLabel}</p>
              <p>{response.snapshot}</p>
              {speechAvailable && (
                <div className="tutor-voice">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={handleVoiceToggle}
                    disabled={speechStatus === 'playing' && !response}
                  >
                    {speechStatus === 'playing' ? 'Stop narration' : 'Play voice explanation'}
                  </button>
                  {speechStatus === 'playing' && <span className="muted">Narrating...</span>}
                </div>
              )}
              {speechError && <p className="tutor-voice__error">{speechError}</p>}
            </div>
            {activeStep && (
              <div className="tutor-steps__focus">
                <div>
                  <p className="eyebrow">Now focus on</p>
                  <p className="tutor-step__title">{activeStep.title}</p>
                </div>
                <p className="muted">{activeStep.detail}</p>
              </div>
            )}
            <div className="tutor-steps__controls">
              <button
                type="button"
                className="btn ghost"
                onClick={() => handleStepAdvance('prev')}
                disabled={safeStepIndex === 0}
              >
                Previous step
              </button>
              <span>
                Step {stepCount ? safeStepIndex + 1 : 0}/{stepCount || 0}
              </span>
              <button
                type="button"
                className="btn ghost"
                onClick={() => handleStepAdvance('next')}
                disabled={!stepCount || safeStepIndex >= stepCount - 1}
              >
                Next step
              </button>
            </div>
            <ol className="tutor-steps">
              {response.steps.map((step, index) => {
                const isActive = index === safeStepIndex
                const isComplete = index < safeStepIndex
                return (
                  <li
                    key={step.title}
                    className={`tutor-step ${isActive ? 'tutor-step--active' : ''} ${
                      isComplete ? 'tutor-step--complete' : ''
                    }`}
                    onClick={() => setActiveStepIndex(index)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setActiveStepIndex(index)
                      }
                    }}
                  >
                    <div className="tutor-step__meta">
                      <span>Step {index + 1}</span>
                      {isComplete && (
                        <span className="tutor-step__status tutor-step__status--reviewed">Reviewed</span>
                      )}
                      {isActive && !isComplete && (
                        <span className="tutor-step__status tutor-step__status--active">Active</span>
                      )}
                    </div>
                    <p className="tutor-step__title">{step.title}</p>
                    <p className="muted">{step.detail}</p>
                  </li>
                )
              })}
            </ol>
            <div className="tutor-summary">
              <p className="tutor-summary__title">Key reminder</p>
              <p>{response.summary}</p>
              <p className="muted">{response.followUp}</p>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default TutorAssistant

const isBrowser = typeof window !== 'undefined'

let activeUtterance = null

const getSynth = () => {
  if (!isBrowser) return null
  return window.speechSynthesis || null
}

export const isSpeechSupported = () => Boolean(getSynth())

export const stopSpeech = () => {
  const synth = getSynth()
  if (!synth) return
  synth.cancel()
  activeUtterance = null
}

const formatSteps = (steps = []) => {
  if (!steps.length) return ''
  const limited = steps.slice(0, 6)
  return limited
    .map((step, index) => `Step ${index + 1}: ${step.title}. ${step.detail}`)
    .join(' ')
}

const buildTutorTranscript = (payload) => {
  if (!payload) return ''
  const segments = [
    `Here is the explanation for ${payload.question}.`,
    payload.snapshot || '',
    formatSteps(payload.steps),
    payload.summary ? `Key reminder: ${payload.summary}.` : '',
    payload.followUp || '',
  ]
  return segments.filter(Boolean).join(' ')
}

export const speakTutorResponse = (payload, options = {}) => {
  const synth = getSynth()
  if (!synth) {
    throw new Error('Speech synthesis not available in this browser.')
  }
  const transcript = buildTutorTranscript(payload)
  if (!transcript.trim()) {
    throw new Error('Nothing to narrate yet.')
  }
  stopSpeech()
  const utterance = new SpeechSynthesisUtterance(transcript)
  utterance.rate = options.rate || 1
  utterance.pitch = options.pitch || 1
  utterance.volume = 1
  activeUtterance = utterance
  return new Promise((resolve, reject) => {
    utterance.onend = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null
      }
      resolve()
    }
    utterance.onerror = (event) => {
      if (activeUtterance === utterance) {
        activeUtterance = null
      }
      reject(event.error || new Error('Speech synthesis failed'))
    }
    synth.speak(utterance)
  })
}

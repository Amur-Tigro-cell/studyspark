const delay = (duration = 600) => new Promise((resolve) => setTimeout(resolve, duration))

const fallbackDistractors = [
  'Ignore the context entirely and hope the concept sticks on its own.',
  'Add more jargon instead of clarifying the desired outcome.',
  'Skip measurement or reflection and assume the idea worked.',
  'Replace deliberate practice with random guessing.',
]

const sanitizeList = (items) => (Array.isArray(items) ? items.filter(Boolean) : [])

export const generateNotes = async (topic) => {
  await delay()

  const subject = topic?.trim() || 'This topic'

  return {
    topic: subject,
    summary: `${subject} is best understood by linking the big promise, the guardrails, and a concrete routine for practice. Use these cards as a scaffold for your own examples.`,
    focusQuestion: `When should you reach for ${subject}, and what decision does it improve?`,
    outcomes: [
      `Spot the situation where ${subject} creates leverage.`,
      `Explain the rule-of-thumb or mental model that keeps ${subject} reliable.`,
      'List a measurable signal that proves your understanding.',
    ],
    pillars: [
      {
        title: '1. Core concept',
        bullets: [
          `Define ${subject} in one sentence and name the inputs, transformation, and outputs.`,
          'Surface the constraint that keeps the concept true (budget, time, data, etc.).',
          'Link the idea to a real learner persona so the stakes feel real.',
        ],
      },
      {
        title: '2. Mechanics',
        bullets: [
          'Break the process into 3–4 checkpoints. What must happen first? What signals progress?',
          `Call out the common failure modes when ${subject} is misapplied.`,
          'Share a debugging tip or heuristic for each failure.',
        ],
      },
      {
        title: '3. Context cues',
        bullets: [
          `List the metrics or observations that suggest it is time to apply ${subject}.`,
          'Contrast at least one alternative approach and explain when to switch.',
          'Capture a “rule-breaker” example to stress-test your understanding.',
        ],
      },
    ],
    practiceRoutine: {
      title: 'Guided example',
      scenario: `Imagine a teammate trying to apply ${subject} on a project. Use these prompts to walk them through it.`,
      steps: [
        'Describe the starting state and the friction you are trying to remove.',
        'List the exact moves (formulas, diagrams, questions) you would use.',
        'Explain what success looks like in numbers or behavior.',
      ],
    },
    retentionHooks: [
      'Build an analogy: compare the concept to something physical or familiar.',
      'Write a one-sentence mantra you could repeat before a quiz.',
      'Sketch a mini timeline that shows “input → processing → output”.',
    ],
    checkpoints: [
      'Can I explain the concept without jargon?',
      'Can I name what breaks if we skip this step?',
      `Can I coach someone else to run ${subject} end-to-end?`,
    ],
  }
}

const flatten = (list) => (Array.isArray(list) ? list : [])

export const generateFlashcards = async (topic, outline = null) => {
  await delay()

  const subject = topic?.trim() || 'this topic'

  if (outline) {
    const cards = []

    if (outline.focusQuestion) {
      cards.push({
        front: outline.focusQuestion,
        back: outline.summary,
      })
    }

    flatten(outline.outcomes)
      .slice(0, 2)
      .forEach((outcome) => {
        cards.push({
          front: `When do you apply ${subject}?`,
          back: outcome,
        })
      })

    flatten(outline.pillars).forEach((pillar) => {
      const header = pillar?.title || 'Key idea'
      flatten(pillar?.bullets)
        .slice(0, 2)
        .forEach((bullet) => {
          cards.push({
            front: `${header}: what should you remember?`,
            back: bullet,
          })
        })
    })

    if (outline.practiceRoutine?.steps?.length) {
      cards.push({
        front: `How do you run the guided example for ${subject}?`,
        back: outline.practiceRoutine.steps.join(' → '),
      })
    }

    flatten(outline.retentionHooks)
      .slice(0, 2)
      .forEach((hook) => {
        cards.push({
          front: `Memory hook for ${subject}`,
          back: hook,
        })
      })

    flatten(outline.checkpoints)
      .slice(0, 2)
      .forEach((checkpoint) => {
        cards.push({
          front: `Self-check: ${checkpoint}`,
          back: 'If you can answer confidently, you understand the concept.',
        })
      })

    return cards.slice(0, 12)
  }

  return [
    {
      front: `What is the primary purpose of ${subject}?`,
      back: 'Identify the decision or behavior this topic improves and why it matters in practice.',
    },
    {
      front: `How do you explain ${subject} to a teammate?`,
      back: 'Use a concrete scenario. Name the trigger, the action, and the measurable outcome.',
    },
    {
      front: `What breaks when ${subject} is ignored?`,
      back: 'Spell out the cost of neglecting the concept so the stakes stay visible.',
    },
    {
      front: `Which adjacent ideas reinforce ${subject}?`,
      back: 'List at least two complimentary frameworks that sharpen retention.',
    },
  ]
}

export const generateQuiz = async (topic) => {
  await delay()

  return {
    prompt: `A team adopted ${topic} last quarter but progress stalled. Which action restores momentum?`,
    choices: [
      'Add more meetings to track compliance',
      'Revisit the desired outcome and redesign the cadence around it',
      'Swap to a brand new framework immediately',
      'Ignore the metric and hope organic usage picks up',
    ],
    answer: 1,
    explanation: 'Frameworks work when they tie back to a crisp outcome. Teams need clarity on why the system exists.',
  }
}

const buildMultipleChoice = ({ id, prompt, correct, explanation, extraChoices = [] }) => {
  const safePrompt = prompt || 'What is the next best move to apply this concept?'
  const safeCorrect = correct || 'Tie the idea back to a measurable outcome and verify it with data.'
  const fillers = extraChoices.filter(Boolean)
  const combined = [safeCorrect, ...fillers, ...fallbackDistractors]
  const trimmed = combined.slice(0, 4)
  while (trimmed.length < 4) {
    trimmed.push(fallbackDistractors[trimmed.length % fallbackDistractors.length])
  }
  return {
    id,
    prompt: safePrompt,
    choices: trimmed,
    answer: 0,
    explanation:
      explanation ||
      'Use the core move highlighted in your notes so the concept stays anchored to a real outcome.',
  }
}

export const generateQuizFromNotes = async ({ topic, outline, markdown } = {}) => {
  await delay(400)

  const safeOutline = outline || {}
  const safeTopic = topic?.trim() || safeOutline.topic || 'this topic'
  const summary = safeOutline.summary || markdown?.split('\n')?.[0] ||
    `${safeTopic} only works when you connect the idea to a measurable outcome.`
  const outcomes = sanitizeList(safeOutline.outcomes)
  const checkpoints = sanitizeList(safeOutline.checkpoints)
  const practiceSteps = sanitizeList(safeOutline.practiceRoutine?.steps)
  const pillars = Array.isArray(safeOutline.pillars) ? safeOutline.pillars : []
  const mechanicsPillar =
    pillars.find((pillar) => pillar.title?.toLowerCase().includes('mechan')) || pillars[0]
  const mechanicsBullet = mechanicsPillar?.bullets?.[0]
  const focusOutcome =
    outcomes[0] || 'Link the concept back to the outcome or decision it improves.'
  const reflectionQuestion =
    checkpoints[0] || `Can I explain ${safeTopic} without jargon and tie it to real stakes?`
  const walkthroughStep =
    practiceSteps[0] || 'Describe the starting state, then list the exact moves you will take.'

  const questions = [
    buildMultipleChoice({
      id: 'notes-quiz-overview',
      prompt: `Why reach for ${safeTopic} according to your notes?`,
      correct: focusOutcome,
      explanation: `Your outline frames ${safeTopic} as a way to achieve: "${focusOutcome}". Anchor every decision to that outcome.`,
      extraChoices: [
        'Because it eliminates the need to measure results.',
        'So you can avoid documenting assumptions or trade-offs.',
        'Mainly to add more slides without clarifying the why.',
      ],
    }),
    buildMultipleChoice({
      id: 'notes-quiz-mechanics',
      prompt: `During the mechanics block for ${safeTopic}, what should you prioritize?`,
      correct:
        mechanicsBullet ||
        'Break the process into checkpoints with inputs, transformation steps, and signals of progress.',
      explanation: mechanicsBullet
        ? `The mechanics pillar literally instructs you to: "${mechanicsBullet}". Use it as your first move.`
        : 'Mechanics are about mapping inputs, steps, and signals so you can see progress.',
      extraChoices: [
        'Skip straight to advanced tricks without defining the process.',
        'Swap frameworks the moment friction appears.',
        'Rely on vibes instead of instrumentation.',
      ],
    }),
    buildMultipleChoice({
      id: 'notes-quiz-checkpoint',
      prompt: `Which self-check question keeps your ${safeTopic} practice honest?`,
      correct: reflectionQuestion,
      explanation: `Self-check prompts like "${reflectionQuestion}" ensure you are applying the idea intentionally.`,
      extraChoices: [
        'Did I use enough buzzwords while presenting this topic?',
        'How fast can I move on without testing it?',
        'Which unrelated task can I do instead?',
      ],
    }),
  ]

  if (walkthroughStep) {
    questions.push(
      buildMultipleChoice({
        id: 'notes-quiz-practice',
        prompt: `What is the first move in your guided example for ${safeTopic}?`,
        correct: walkthroughStep,
        explanation: `Your practice routine starts by saying: "${walkthroughStep}". Mirror that when coaching someone else.`,
        extraChoices: [
          'Jump straight to the final metric without clarifying the scenario.',
          'Ignore the teammate and work solo.',
          'Swap topics mid-way to keep things exciting.',
        ],
      }),
    )
  }

  return questions.slice(0, 4)
}

const buildTutorPlan = (mode, subject, topic) => {
  const focus = topic || 'your study goal'
  const prompt = subject || 'this concept'
  const normalizedMode = ['analogy', 'debug'].includes(mode) ? mode : 'step'

  if (normalizedMode === 'analogy') {
    return {
      mode: 'analogy',
      snapshot: `We will translate ${prompt} into a vivid analogy, map each part back to the real concept, and then apply it to ${focus}.`,
      steps: [
        {
          title: '1. State the promise',
          detail: `Describe ${prompt} in one crisp sentence. Name the input, the transformation, and the result you expect inside ${focus}.`,
        },
        {
          title: '2. Build the analogy',
          detail: 'Match each part of the concept to something tactile (cooking, sports, music). The pieces must line up one-to-one.',
        },
        {
          title: '3. Map it back',
          detail: `Return to the real concept and label which piece of the analogy matches each mechanic of ${prompt}.`,
        },
        {
          title: '4. Run a scenario',
          detail: `Describe how the analogy helps you execute ${prompt} on a real ${focus} task, including how you would measure success.`,
        },
      ],
      summary: `If every element of the analogy has a partner inside ${prompt}, you now own a memorable mental model. Use it the next time ${focus} comes up.`,
      followUp: 'Ask for a second analogy or a counter-example if you need to stress-test the comparison.',
    }
  }

  if (normalizedMode === 'debug') {
    return {
      mode: 'debug',
      snapshot: `Let’s troubleshoot ${prompt}. We will list the symptoms, isolate the faulty assumption, propose a fix, and lock in a test for ${focus}.`,
      steps: [
        {
          title: '1. Spot the symptom',
          detail: `Describe what is breaking when you apply ${prompt}. Use measurable signals from ${focus}.`,
        },
        {
          title: '2. Inspect assumptions',
          detail: 'List the inputs, prerequisites, or guardrails you might be skipping. Name the most fragile step.',
        },
        {
          title: '3. Apply a fix',
          detail: `Choose one adjustment (scope, data, cadence) that would steady ${prompt} and explain why it should work.`,
        },
        {
          title: '4. Verify learning',
          detail: `Design a quick test or reflection that proves the fix worked inside ${focus}.`,
        },
      ],
      summary: `Great debugging keeps ${prompt} tied to outcomes. When you log each assumption and test result, you build a repeatable playbook for ${focus}.`,
      followUp: 'Need more help? Ask for a failure-mode checklist or a way to automate the verification step.',
    }
  }

  return {
    mode: 'step',
    snapshot: `Let’s break down ${prompt} with ${focus} in mind. We will define the idea, justify it, apply it, and finish with a checkpoint.`,
    steps: [
      {
        title: '1. Core idea',
        detail: `Explain ${prompt} like you are teaching a friend. List the inputs, the action, and the output.`,
      },
      {
        title: '2. Why it works',
        detail: 'Surface the mental model or rule behind the concept. Call out the constraint that keeps it true.',
      },
      {
        title: '3. Apply it',
        detail: `Use a quick scenario inside ${focus}. Describe the trigger, the move you make, and how you measure success.`,
      },
      {
        title: '4. Check yourself',
        detail: 'Ask: what would break if you removed this step? If you can answer that, you understand the concept.',
      },
    ],
    summary: `Remember: ${prompt} is valuable when it moves a real metric. Tie every explanation back to the outcome you care about in ${focus}.`,
    followUp:
      'Need more depth? Ask for an analogy, a proof-style breakdown, or a debugging checklist for when the concept fails.',
  }
}

export const askTutor = async ({ question, context, mode }) => {
  await delay(700)

  const safeQuestion = question?.trim() || 'this concept'
  const topic = context?.trim() || 'your study goal'
  const plan = buildTutorPlan(mode, safeQuestion, topic)

  return {
    question: safeQuestion,
    context: topic,
    mode: plan.mode,
    snapshot: plan.snapshot,
    steps: plan.steps,
    summary: plan.summary,
    followUp: plan.followUp,
  }
}

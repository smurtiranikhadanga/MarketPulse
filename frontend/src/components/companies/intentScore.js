const intentScoreBands = [
  { label: 'Low', min: 0, max: 39 },
  { label: 'Medium', min: 40, max: 69 },
  { label: 'High', min: 70, max: 100 },
]

/** Returns the assessment-defined band for an already supplied final score. */
export function classifyIntentScore(score) {
  if (!Number.isFinite(score)) return null
  return intentScoreBands.find(({ min, max }) => score >= min && score <= max)?.label ?? null
}

export function isHighIntentScore(score) {
  return classifyIntentScore(score) === 'High'
}

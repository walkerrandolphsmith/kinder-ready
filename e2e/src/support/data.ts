export const allVariants = {
  letters: ['pair', 'upper', 'lower', 'picture'],
  numbers: ['numeral', 'fingers', 'objects'],
  counting: ['scattered', 'rows'],
  shapes: ['shape'],
  sight: ['word', 'picture'],
}

type Result = 'correct' | 'incorrect' | 'skipped'

/** Saved data with the given answers, all in one session. */
export function savedData(
  answers: [itemId: string, result: Result][],
  settings: Record<string, unknown> = {},
) {
  return {
    version: 1,
    attempts: answers.map(([itemId, result], i) => ({
      id: `seed-${i}`,
      itemId,
      category: itemId.split(':')[0],
      variant: {
        letters: 'upper',
        numbers: 'numeral',
        counting: 'rows',
        shapes: 'shape',
        sight: 'word',
      }[itemId.split(':')[0] as 'letters'],
      result,
      at: Date.UTC(2026, 10, 20, 10, 0, i),
      sessionId: 'seed-session',
    })),
    sessions: [
      {
        id: 'seed-session',
        startedAt: Date.UTC(2026, 10, 20, 10),
        endedAt: Date.UTC(2026, 10, 20, 10, 5),
        flow: 'categories',
        categories: ['letters'],
        length: 10,
      },
    ],
    settings: {
      childName: '',
      sessionLength: 10,
      flow: 'categories',
      categories: ['letters'],
      variants: allVariants,
      ...settings,
    },
  }
}

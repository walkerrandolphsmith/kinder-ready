import type { Category, Variant } from '@/content/categories'

import type { Attempt, Result } from './storage'

let counter = 0

export function attempt(
  itemId: string,
  result: Result,
  overrides: Partial<Attempt> = {},
): Attempt {
  counter += 1
  const [category, key] = itemId.split(':') as [Category, string]
  const defaultVariant: Record<Category, Variant> = {
    letters: 'upper',
    numbers: 'numeral',
    counting: 'rows',
    shapes: 'shape',
    sight: 'word',
    sounds: 'repeat',
  }
  return {
    id: `a${counter}-${key}`,
    itemId,
    category,
    variant: defaultVariant[category],
    result,
    at: counter * 1000,
    sessionId: 's1',
    ...overrides,
  }
}

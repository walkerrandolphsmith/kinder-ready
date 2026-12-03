/**
 * Letters, numerals and sight words rotate among a few very legible fonts,
 * so the child learns the letter rather than one font's drawing of it. All
 * are upright and plain; none is cursive, script, italic or decorative.
 *
 * - Andika (sans): made by SIL for early readers. Single-story "a" and "g".
 * - Atkinson Hyperlegible (sans): made by the Braille Institute for low-vision
 *   readers. Double-story "a", single-story "g".
 * - Literata (serif): a book face. Double-story "a" and "g", as in most print.
 *
 * Each tells capital I from lowercase l (serifs on I, a tail or foot on l).
 * Lexend was left out because its I and l are both plain bars, which makes
 * a single-letter card ambiguous.
 *
 * The files are self-hosted (Google Fonts' Latin subsets, with their OFL
 * licenses) in src/app/fonts, so the app makes no font requests.
 */
export const CARD_FONTS = ['andika', 'atkinson', 'literata'] as const

export type CardFont = (typeof CARD_FONTS)[number]

export const CARD_FONT_LABELS: Record<CardFont, string> = {
  andika: 'Andika (sans)',
  atkinson: 'Atkinson Hyperlegible (sans)',
  literata: 'Literata (serif)',
}

export function isCardFont(value: unknown): value is CardFont {
  return (
    typeof value === 'string' &&
    (CARD_FONTS as readonly string[]).includes(value)
  )
}

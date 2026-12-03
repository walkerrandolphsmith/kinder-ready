/**
 * The picture shown on a "letter with a picture" card. Each word starts with
 * the letter's usual sound and the emoji should be hard to name any other
 * way. Review this list before changing it: a picture a child calls by
 * another name ("kitty" for cat) teaches the wrong sound.
 *
 * Letters set to null have no picture, so they never get the picture
 * variant:
 * - Q: the only common emoji are a queen that reads as a princess and a crown.
 * - X: no common word starts with the /ks/ sound. "Xylophone" starts with a
 *   /z/ sound and "fox" only ends with x, so either would mislead.
 *
 * Pictures are emoji, so they come from the device's own emoji font: there
 * are no image files or external URLs.
 */
export type LetterPicture = { word: string; emoji: string }

export const LETTER_PICTURES: Record<string, LetterPicture | null> = {
  A: { word: 'apple', emoji: '🍎' },
  B: { word: 'banana', emoji: '🍌' },
  C: { word: 'car', emoji: '🚗' },
  D: { word: 'dog', emoji: '🐕' },
  E: { word: 'egg', emoji: '🥚' },
  F: { word: 'fish', emoji: '🐟' },
  G: { word: 'grapes', emoji: '🍇' },
  H: { word: 'house', emoji: '🏠' },
  I: { word: 'ice cream', emoji: '🍦' },
  J: { word: 'jellyfish', emoji: '🪼' },
  K: { word: 'kite', emoji: '🪁' },
  L: { word: 'lion', emoji: '🦁' },
  M: { word: 'monkey', emoji: '🐒' },
  N: { word: 'nose', emoji: '👃' },
  O: { word: 'octopus', emoji: '🐙' },
  P: { word: 'pizza', emoji: '🍕' },
  Q: null,
  R: { word: 'rainbow', emoji: '🌈' },
  S: { word: 'sun', emoji: '☀️' },
  T: { word: 'turtle', emoji: '🐢' },
  U: { word: 'umbrella', emoji: '☂️' },
  V: { word: 'volcano', emoji: '🌋' },
  W: { word: 'whale', emoji: '🐳' },
  X: null,
  Y: { word: 'yo-yo', emoji: '🪀' },
  Z: { word: 'zebra', emoji: '🦓' },
}

/**
 * Sight words for pre-K and kindergarten.
 *
 * Source: Edward W. Dolch, "A Basic Sight Vocabulary", The Elementary School
 * Journal 36(6), 1936, pp. 456–460. The list below is all 40 words of the
 * Dolch pre-primer list, plus 10 words from the Dolch primer list, chosen
 * because they are short, common in early readers, or easy to picture.
 *
 * `picture` is set only for words a picture can show without doubt (colors,
 * number words, a few actions). Abstract words such as "the" or "said" stay
 * word-only, so they never get the "word with a picture" variant.
 */
export type SightWord = { word: string; picture?: string }

export const DOLCH_PRE_PRIMER: SightWord[] = [
  { word: 'a' },
  { word: 'and' },
  { word: 'away' },
  { word: 'big' },
  { word: 'blue', picture: '🔵' },
  { word: 'can' },
  { word: 'come' },
  { word: 'down' },
  { word: 'find' },
  { word: 'for' },
  { word: 'funny', picture: '😂' },
  { word: 'go' },
  { word: 'help' },
  { word: 'here' },
  { word: 'I' },
  { word: 'in' },
  { word: 'is' },
  { word: 'it' },
  { word: 'jump' },
  { word: 'little' },
  { word: 'look', picture: '👀' },
  { word: 'make' },
  { word: 'me' },
  { word: 'my' },
  { word: 'not' },
  { word: 'one', picture: '⭐' },
  { word: 'play' },
  { word: 'red', picture: '🔴' },
  { word: 'run', picture: '🏃' },
  { word: 'said' },
  { word: 'see' },
  { word: 'the' },
  { word: 'three', picture: '⭐⭐⭐' },
  { word: 'to' },
  { word: 'two', picture: '⭐⭐' },
  { word: 'up' },
  { word: 'we' },
  { word: 'where' },
  { word: 'yellow', picture: '🟡' },
  { word: 'you' },
]

export const DOLCH_PRIMER_SUBSET: SightWord[] = [
  { word: 'all' },
  { word: 'am' },
  { word: 'at' },
  { word: 'brown', picture: '🟤' },
  { word: 'eat', picture: '🍽️' },
  { word: 'four', picture: '⭐⭐⭐⭐' },
  { word: 'he' },
  { word: 'like' },
  { word: 'ride', picture: '🚲' },
  { word: 'she' },
]

export const SIGHT_WORDS: SightWord[] = [
  ...DOLCH_PRE_PRIMER,
  ...DOLCH_PRIMER_SUBSET,
]

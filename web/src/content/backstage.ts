/**
 * Backstage: reading terms and teaching order for the parent or instructor.
 * The page is static. It reads no saved data and changes none.
 *
 * Keep the facts as they are. Age ranges are approximate norms, not
 * deadlines, and the page says so. Each "In the app" note must describe only
 * what the app does today. A note's `words` must be sight words the app
 * shows (a unit test checks this).
 */

export type BackstageSection = { id: string; title: string }

export const BACKSTAGE_SECTIONS: readonly BackstageSection[] = [
  { id: 'terms', title: 'Terms' },
  { id: 'teaching-order', title: 'Teaching order' },
  { id: 'difficulty', title: 'How to judge difficulty' },
  { id: 'speech', title: 'Speech development and scoring' },
]

/** Where the app already practices a concept. */
export type InApp = {
  note: string
  /** Sight words from the app that show the concept. */
  words?: readonly string[]
}

export type Term = {
  id: string
  term: string
  /** Another name for the same idea. */
  aka?: string
  definition: string
  examples: readonly string[]
  inApp?: InApp
}

export const TERMS: readonly Term[] = [
  {
    id: 'phoneme',
    term: 'Phoneme',
    definition: 'A single speech sound.',
    examples: ['/m/', '/sh/'],
  },
  {
    id: 'grapheme',
    term: 'Grapheme',
    definition: 'The letter or letters that spell one phoneme.',
    examples: ['m', 'sh', 'igh'],
  },
  {
    id: 'phonics',
    term: 'Phonics',
    definition:
      'Linking graphemes to phonemes. Children use phonics to read and spell.',
    examples: ['s says /s/', 'sh says /sh/'],
    inApp: {
      note: 'Letter cards ask for the letter name. The “letter with a picture” style shows a word that starts with the letter’s usual sound, such as S with a sun. Learn teaches the sounds: the child hears each sound and sees the mouth, finds it in words, then says it back while you mark it.',
    },
  },
  {
    id: 'phonemic-awareness',
    term: 'Phonemic awareness',
    definition:
      'Hearing and working with sounds, with no print. The child only listens and speaks.',
    examples: ['“What sound starts sun?”'],
  },
  {
    id: 'continuous-sound',
    term: 'Continuous sound',
    definition: 'A sound you can hold for as long as your breath lasts.',
    examples: ['m', 's', 'f', 'n', 'l', 'r', 'v', 'z', 'sh', 'th'],
  },
  {
    id: 'stop-sound',
    term: 'Stop sound',
    definition: 'A short pop of sound. You cannot hold it.',
    examples: ['b', 'd', 'g', 'p', 't', 'k', 'ch'],
  },
  {
    id: 'consonant-digraph',
    term: 'Consonant digraph',
    definition:
      'Two letters that make one new sound. “shhhh” is a consonant digraph and a continuous sound.',
    examples: ['sh', 'ch', 'th', 'wh', 'ck', 'ng', 'ph'],
    inApp: {
      note: 'Some sight words start with a digraph.',
      words: ['she', 'the', 'where'],
    },
  },
  {
    id: 'consonant-blend',
    term: 'Consonant blend',
    definition:
      'Two or three consonants side by side. You still hear each sound.',
    examples: ['bl', 'st', 'tr', 'str'],
    inApp: {
      note: 'Some sight words have a blend at the start or the end.',
      words: ['play', 'brown', 'jump', 'and'],
    },
  },
  {
    id: 'trigraph',
    term: 'Trigraph',
    definition: 'Three letters that make one sound.',
    examples: ['tch in catch', 'dge in badge', 'igh in night'],
  },
  {
    id: 'voiced-unvoiced',
    term: 'Voiced and unvoiced pair',
    definition:
      'Two sounds with the same mouth shape. The throat buzzes for one and not for the other.',
    examples: ['th in this and thin', 'z and s', 'v and f'],
  },
  {
    id: 'cvc-word',
    term: 'CVC word',
    definition:
      'A consonant, a vowel, then a consonant. CVC words are the first words children decode.',
    examples: ['mom', 'sun', 'bus'],
    inApp: {
      note: 'Some sight words are CVC words. The app shows them as sight words, so the child reads them whole.',
      words: ['big', 'can', 'not', 'red', 'run'],
    },
  },
  {
    id: 'silent-e',
    term: 'Silent e',
    aka: 'VCe',
    definition:
      'An e at the end of a word that makes no sound. It changes the vowel before it.',
    examples: ['cap to cape'],
    inApp: {
      note: 'Some sight words end in a silent e.',
      words: ['make', 'like', 'ride'],
    },
  },
  {
    id: 'vowel-team',
    term: 'Vowel team',
    definition: 'Two letters that spell one vowel sound together.',
    examples: ['ai', 'ee', 'oa'],
    inApp: {
      note: 'Some sight words have a vowel team.',
      words: ['see', 'eat', 'play'],
    },
  },
  {
    id: 'r-controlled-vowel',
    term: 'R-controlled vowel',
    definition: 'A vowel followed by r. The r changes the vowel sound.',
    examples: ['ar', 'or', 'er'],
    inApp: {
      note: 'Some sight words have an r-controlled vowel.',
      words: ['for'],
    },
  },
  {
    id: 'diphthong',
    term: 'Diphthong',
    definition: 'A gliding vowel sound. The mouth moves during the sound.',
    examples: ['oi', 'ou'],
  },
  {
    id: 'scope-and-sequence',
    term: 'Scope and sequence',
    definition: 'The order in which a curriculum teaches these skills.',
    examples: ['The teaching order below'],
  },
]

export type TeachingStep = {
  title: string
  detail: string
  examples: readonly string[]
}

export const TEACHING_ORDER: readonly TeachingStep[] = [
  {
    title: 'High-use single sounds',
    detail:
      'Start with sounds that come up often. Teach continuous sounds first.',
    examples: ['s', 'a', 't', 'p', 'i', 'n', 'm', '“SATPIN”'],
  },
  {
    title: 'The other single sounds, then CVC words',
    detail:
      'Teach the remaining single consonants and the short vowels. Then blend them into CVC words.',
    examples: ['mom', 'sun', 'bus'],
  },
  {
    title: 'Consonant digraphs',
    detail: 'Teach sh, ch, th, wh and ck. Teach ng after them.',
    examples: ['sh', 'ch', 'th', 'wh', 'ck', 'ng'],
  },
  {
    title: 'Consonant blends',
    detail: 'Teach blends at the start of a word first. Then teach end blends.',
    examples: ['st', 'bl', 'nd', 'mp'],
  },
  {
    title: 'Silent e, vowel teams and r-controlled vowels',
    detail:
      'Teach silent e first. Then teach vowel teams and r-controlled vowels.',
    examples: ['cape', 'ai', 'ee', 'ar', 'or'],
  },
  {
    title: 'Diphthongs, trigraphs and longer words',
    detail:
      'Teach diphthongs and trigraphs. Then read words with more than one syllable.',
    examples: ['oi', 'ou', 'tch', 'igh'],
  },
]

export const KINDERGARTEN_ENTRY: readonly string[] = [
  'At kindergarten entry, schools expect letter names and some single letter sounds.',
  'Children usually learn digraphs during kindergarten and first grade.',
]

export const KINDERGARTEN_IN_APP: InApp = {
  note: 'The Letters category practices letter names, A to Z, in uppercase and lowercase. Learn teaches one sound for each letter. In “Say it back” you mark each sound correct or incorrect, and Progress shows the results under Letter sounds.',
}

export type DifficultyRule = {
  title: string
  detail: string
  examples?: readonly string[]
  inApp?: InApp
}

export const DIFFICULTY_RULES: readonly DifficultyRule[] = [
  {
    title: 'Frequency',
    detail:
      'A sound that comes up often in early words is easier. Teach it first.',
  },
  {
    title: 'Continuous before stop',
    detail:
      'Teach continuous sounds before stop sounds. You can hold a continuous sound, so it is easier to blend.',
  },
  {
    title: 'One spelling, one sound first',
    detail:
      'Teach letters that always make one sound first. Teach letters with several sounds later.',
    examples: [
      'm is always /m/',
      'c, g, th and the vowels have several sounds',
    ],
  },
  {
    title: 'Teach look-alikes and sound-alikes apart',
    detail:
      'Teach letters that look alike or sound alike at different times. Do not teach them together.',
    examples: ['b and d', 'm and n', 'short e and short i'],
    inApp: {
      note: 'The “lowercase only” letter style shows b, d, p and q with no uppercase partner. Use it to see which ones the child mixes up.',
    },
  },
  {
    title: 'Developmental speech',
    detail:
      'Some sounds are hard for young mouths to say. Children say them clearly later. See the next section.',
  },
]

export type SpeechAge = { age: string; sounds: readonly string[] }

/** Approximate ages by which most children say these sounds clearly. */
export const SPEECH_AGES: readonly SpeechAge[] = [
  { age: 'About 3', sounds: ['p', 'b', 'm', 'h', 'w'] },
  { age: 'About 4', sounds: ['k', 'g', 't', 'd', 'f', 'n'] },
  { age: 'About 5–6', sounds: ['s', 'z', 'sh', 'ch', 'j', 'l'] },
  { age: 'Often 6–7', sounds: ['r', 'th'] },
]

export const SPEECH_NOTE =
  'These ages are approximate. Each child develops at their own pace.'

export const SCORING_GUIDANCE: readonly string[] = [
  'A child who says “fum” for thumb or “wabbit” for rabbit is developing speech normally. This is not a reading error.',
  'Score whether the child knows which sound goes with the letters. Do not score how cleanly the child says it.',
]

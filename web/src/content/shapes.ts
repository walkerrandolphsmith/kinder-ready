export const SHAPES = [
  'circle',
  'square',
  'triangle',
  'rectangle',
  'oval',
  'star',
  'heart',
  'diamond',
  'pentagon',
  'trapezoid',
  'hexagon',
  'octagon',
] as const

export type Shape = (typeof SHAPES)[number]

export const SHAPE_LABELS: Record<Shape, string> = {
  circle: 'circle',
  square: 'square',
  triangle: 'triangle',
  rectangle: 'rectangle',
  oval: 'oval',
  star: 'star',
  heart: 'heart',
  diamond: 'diamond (rhombus)',
  pentagon: 'pentagon',
  trapezoid: 'trapezoid',
  hexagon: 'hexagon',
  octagon: 'octagon',
}

/**
 * A triangle card shows one of these at random, so the child learns that all
 * three are triangles. They stay one tracked item; the form shown is recorded
 * on each attempt.
 */
export const TRIANGLE_FORMS = ['equilateral', 'isosceles', 'scalene'] as const

export type TriangleForm = (typeof TRIANGLE_FORMS)[number]

export function isTriangleForm(value: unknown): value is TriangleForm {
  return (
    typeof value === 'string' &&
    (TRIANGLE_FORMS as readonly string[]).includes(value)
  )
}

/**
 * The largest turn, in degrees either way, for each shape. A square turned
 * 45° is a diamond, and a diamond turned 45° is a square, so those stay
 * nearly upright. Circles look the same at any turn.
 */
export const SHAPE_MAX_ROTATION: Record<Shape, number> = {
  circle: 0,
  square: 10,
  triangle: 30,
  rectangle: 15,
  oval: 20,
  star: 30,
  heart: 15,
  diamond: 5,
  pentagon: 36,
  trapezoid: 15,
  hexagon: 30,
  octagon: 22,
}

/** Fill colors with strong contrast on the white card. */
export const SHAPE_COLORS = [
  '#d62828',
  '#1d4ed8',
  '#15803d',
  '#7c3aed',
  '#c2410c',
  '#0f766e',
  '#be185d',
] as const

/** Like items for counting cards. Each is easy to tell apart and count. */
export const COUNTING_OBJECTS = [
  '🍎',
  '⭐',
  '🐟',
  '🚗',
  '🌸',
  '🐞',
  '🍪',
  '🎈',
  '🦆',
  '⚽',
] as const

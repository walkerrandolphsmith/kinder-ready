import type { Shape, TriangleForm } from '@/content/shapes'

export type Point = readonly [number, number]

/** A cubic Bézier segment: two control points and the end point. */
export type Bezier = readonly [Point, Point, Point]

/**
 * The outline of a shape in a 200 × 200 box around its center (100, 100).
 * Every stroked outline stays within 98 of the center, so a card can turn it
 * any way at full size without a corner leaving the box, and its bounding box
 * is centered so it sits in the middle of the card.
 */
export type ShapeGeometry =
  | { kind: 'circle'; r: number }
  | { kind: 'ellipse'; rx: number; ry: number }
  | { kind: 'polygon'; points: Point[] }
  | { kind: 'curve'; start: Point; segments: Bezier[] }

/** Stroke width in box units; ShapeSvg undoes the card's scale on it. */
export const SHAPE_STROKE_WIDTH = 4

/** Points of a regular polygon around (100, 100), starting at the top. */
function regularPolygon(
  sides: number,
  radius: number,
  turnDegrees = 0,
): Point[] {
  return Array.from({ length: sides }, (_, i): Point => {
    const angle =
      (2 * Math.PI * i) / sides - Math.PI / 2 + (turnDegrees * Math.PI) / 180
    return [100 + radius * Math.cos(angle), 100 + radius * Math.sin(angle)]
  })
}

/** Moves points so their bounding box is centered on (100, 100). */
function boxCentered(points: Point[]): Point[] {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const dx = 100 - (Math.min(...xs) + Math.max(...xs)) / 2
  const dy = 100 - (Math.min(...ys) + Math.max(...ys)) / 2
  return points.map(([x, y]) => [x + dx, y + dy])
}

const TRIANGLE_POINTS: Record<TriangleForm, Point[]> = {
  // All sides equal.
  equilateral: boxCentered(regularPolygon(3, 83)),
  // Two equal sides, tall and narrow.
  isosceles: [
    [100, 11],
    [135, 189],
    [65, 189],
  ],
  // All three sides and angles different.
  scalene: [
    [57, 53],
    [183, 140],
    [17, 147],
  ],
}

const HEART: ShapeGeometry = {
  kind: 'curve',
  start: [100, 177],
  segments: [
    [
      [45, 136],
      [16, 103],
      [16, 69],
    ],
    [
      [16, 40],
      [40, 23],
      [64, 23],
    ],
    [
      [81, 23],
      [94, 35],
      [100, 50],
    ],
    [
      [106, 35],
      [119, 23],
      [136, 23],
    ],
    [
      [160, 23],
      [184, 40],
      [184, 69],
    ],
    [
      [184, 103],
      [155, 136],
      [100, 177],
    ],
  ],
}

export function shapeGeometry(
  shape: Shape,
  form?: TriangleForm,
): ShapeGeometry {
  switch (shape) {
    case 'circle':
      return { kind: 'circle', r: 88 }
    case 'oval':
      return { kind: 'ellipse', rx: 92, ry: 56 }
    case 'square':
      return {
        kind: 'polygon',
        points: [
          [34, 34],
          [166, 34],
          [166, 166],
          [34, 166],
        ],
      }
    case 'rectangle':
      return {
        kind: 'polygon',
        points: [
          [16, 56],
          [184, 56],
          [184, 144],
          [16, 144],
        ],
      }
    case 'triangle':
      return { kind: 'polygon', points: TRIANGLE_POINTS[form ?? 'equilateral'] }
    case 'pentagon':
      return { kind: 'polygon', points: boxCentered(regularPolygon(5, 88)) }
    case 'hexagon':
      // Flat top and bottom.
      return { kind: 'polygon', points: regularPolygon(6, 92, 30) }
    case 'octagon':
      return { kind: 'polygon', points: regularPolygon(8, 92, 22.5) }
    case 'trapezoid':
      // Isosceles: a long base, a short top and equal slanted sides.
      return {
        kind: 'polygon',
        points: [
          [17, 144],
          [183, 144],
          [139, 56],
          [61, 56],
        ],
      }
    case 'diamond':
      return {
        kind: 'polygon',
        points: [
          [100, 6],
          [162, 100],
          [100, 194],
          [38, 100],
        ],
      }
    case 'star':
      return {
        kind: 'polygon',
        points: boxCentered(
          Array.from({ length: 10 }, (_, i): Point => {
            const r = i % 2 === 0 ? 88 : 35
            const angle = (Math.PI / 5) * i - Math.PI / 2
            return [100 + r * Math.cos(angle), 100 + r * Math.sin(angle)]
          }),
        ),
      }
    case 'heart':
      return HEART
  }
}

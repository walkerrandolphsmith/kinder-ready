import { describe, expect, it } from 'vitest'

import {
  SHAPE_MAX_ROTATION,
  SHAPE_SCALE,
  type Shape,
  SHAPES,
  TRIANGLE_FORMS,
  type TriangleForm,
} from '@/content/shapes'

import {
  type Bezier,
  type Point,
  SHAPE_STROKE_WIDTH,
  type ShapeGeometry,
  shapeGeometry,
} from './shapeGeometry'

const dist = ([x, y]: Point) => Math.hypot(x - 100, y - 100)

function bezierPoint(p0: Point, [p1, p2, p3]: Bezier, t: number): Point {
  const u = 1 - t
  const at = (i: 0 | 1) =>
    u ** 3 * p0[i] +
    3 * u * u * t * p1[i] +
    3 * u * t * t * p2[i] +
    t ** 3 * p3[i]
  return [at(0), at(1)]
}

/** Furthest distance of the outline itself from the center (100, 100). */
function outlineExtent(g: ShapeGeometry): number {
  switch (g.kind) {
    case 'circle':
      return g.r
    case 'ellipse':
      return Math.max(g.rx, g.ry)
    case 'polygon':
      return Math.max(...g.points.map(dist))
    case 'curve': {
      let max = dist(g.start)
      let from = g.start
      for (const seg of g.segments) {
        for (let i = 0; i <= 200; i++)
          max = Math.max(max, dist(bezierPoint(from, seg, i / 200)))
        from = seg[2]
      }
      return max
    }
  }
}

type Case = { shape: Shape; form?: TriangleForm; name: string }

const cases = SHAPES.flatMap((shape): Case[] =>
  shape === 'triangle'
    ? TRIANGLE_FORMS.map(form => ({ shape, form, name: `triangle (${form})` }))
    : [{ shape, name: shape }],
)

describe('shape geometry', () => {
  // The SVG box is 200 × 200 around (100, 100). Turning about the center
  // keeps every point's distance, so a radius bound covers every turn.
  it.each(cases)(
    'keeps $name inside the box at any turn',
    ({ shape, form }) => {
      const extent =
        outlineExtent(shapeGeometry(shape, form)) * SHAPE_SCALE.max +
        SHAPE_STROKE_WIDTH / 2
      expect(extent).toBeLessThanOrEqual(98)
    },
  )

  it('keeps a turned full-size scalene triangle corner inside the box', () => {
    const g = shapeGeometry('triangle', 'scalene')
    if (g.kind !== 'polygon') throw new Error('expected a polygon')
    const turn = (SHAPE_MAX_ROTATION.triangle * Math.PI) / 180
    for (const sign of [1, -1])
      for (const [x, y] of g.points) {
        const a = sign * turn
        const tx = 100 + (x - 100) * Math.cos(a) - (y - 100) * Math.sin(a)
        const ty = 100 + (x - 100) * Math.sin(a) + (y - 100) * Math.cos(a)
        for (const v of [tx, ty]) {
          expect(v).toBeGreaterThanOrEqual(SHAPE_STROKE_WIDTH / 2)
          expect(v).toBeLessThanOrEqual(200 - SHAPE_STROKE_WIDTH / 2)
        }
      }
  })

  it.each([
    ['equilateral', 1],
    ['isosceles', 2],
    ['scalene', 3],
  ] as [TriangleForm, number][])(
    'draws an %s triangle with %i distinct side lengths',
    (form, distinct) => {
      const g = shapeGeometry('triangle', form)
      if (g.kind !== 'polygon') throw new Error('expected a polygon')
      expect(g.points).toHaveLength(3)
      const [a, b, c] = g.points as [Point, Point, Point]
      const pairs: [Point, Point][] = [
        [a, b],
        [b, c],
        [c, a],
      ]
      const sides = pairs.map(([p, q]) =>
        Math.round(Math.hypot(p[0] - q[0], p[1] - q[1])),
      )
      expect(new Set(sides).size).toBe(distinct)
    },
  )
})

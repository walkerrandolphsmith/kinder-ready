import type { Shape, TriangleForm } from '@/content/shapes'

/** Points of a regular polygon with `sides` sides around (100, 100). */
function regularPolygon(sides: number, radius: number): string {
  return Array.from({ length: sides }, (_, i) => {
    // Start at the top so a pentagon stands on a flat side.
    const angle = (2 * Math.PI * i) / sides - Math.PI / 2
    return `${(100 + radius * Math.cos(angle)).toFixed(1)},${(100 + radius * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}

const TRIANGLE_POINTS: Record<TriangleForm, string> = {
  // All sides equal (side 180).
  equilateral: '100,22 190,178 10,178',
  // Two equal sides, tall and narrow.
  isosceles: '100,6 158,194 42,194',
  // All three sides different.
  scalene: '62,18 194,176 6,148',
}

// Each shape is drawn in a 200 × 200 box around its center (100, 100).
function ShapePath({ shape, form }: { shape: Shape; form?: TriangleForm }) {
  switch (shape) {
    case 'circle':
      return <circle cx={100} cy={100} r={88} />
    case 'square':
      return <rect x={30} y={30} width={140} height={140} />
    case 'rectangle':
      return <rect x={8} y={52} width={184} height={96} />
    case 'oval':
      return <ellipse cx={100} cy={100} rx={92} ry={56} />
    case 'triangle':
      return <polygon points={TRIANGLE_POINTS[form ?? 'equilateral']} />
    case 'pentagon':
      return <polygon points={regularPolygon(5, 94)} />
    case 'hexagon':
      // Flat top and bottom.
      return (
        <polygon
          points={regularPolygon(6, 92)}
          transform="rotate(30 100 100)"
        />
      )
    case 'octagon':
      return (
        <polygon
          points={regularPolygon(8, 92)}
          transform="rotate(22.5 100 100)"
        />
      )
    case 'trapezoid':
      // Isosceles: a long base, a short top and equal slanted sides.
      return <polygon points="6,150 194,150 144,50 56,50" />
    case 'diamond':
      return <polygon points="100,6 162,100 100,194 38,100" />
    case 'star': {
      const points = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 === 0 ? 94 : 38
        const angle = (Math.PI / 5) * i - Math.PI / 2
        return `${(100 + r * Math.cos(angle)).toFixed(1)},${(106 + r * Math.sin(angle)).toFixed(1)}`
      })
      return <polygon points={points.join(' ')} />
    }
    case 'heart':
      return (
        <path d="M100 180 C 40 135, 8 100, 8 62 C 8 30, 34 12, 60 12 C 80 12, 94 24, 100 40 C 106 24, 120 12, 140 12 C 166 12, 192 30, 192 62 C 192 100, 160 135, 100 180 Z" />
      )
    default:
      return null
  }
}

export function ShapeSvg({
  shape,
  color,
  turn,
  scale,
  form,
}: {
  shape: Shape
  color: string
  turn: number
  scale: number
  form?: TriangleForm
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className="h-[min(82cqh,82cqw)] w-[min(82cqh,82cqw)]"
      role="img"
      aria-label="A shape"
      data-shape={shape}
    >
      <g
        transform={`rotate(${turn} 100 100) translate(100 100) scale(${scale}) translate(-100 -100)`}
        fill={color}
        stroke="#111827"
        strokeWidth={4 / scale}
        strokeLinejoin="round"
      >
        <ShapePath shape={shape} form={form} />
      </g>
    </svg>
  )
}

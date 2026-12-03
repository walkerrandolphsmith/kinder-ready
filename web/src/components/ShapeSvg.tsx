import type { Shape } from '@/content/shapes'

// Each shape is drawn in a 200 × 200 box around its center (100, 100).
function ShapePath({ shape }: { shape: Shape }) {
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
      return <polygon points="100,14 190,170 10,170" />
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
}: {
  shape: Shape
  color: string
  turn: number
  scale: number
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
        <ShapePath shape={shape} />
      </g>
    </svg>
  )
}

import type { Shape, TriangleForm } from '@/content/shapes'
import {
  type Point,
  SHAPE_STROKE_WIDTH,
  shapeGeometry,
} from '@/lib/shapeGeometry'

const pt = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`

function ShapePath({ shape, form }: { shape: Shape; form?: TriangleForm }) {
  const g = shapeGeometry(shape, form)
  switch (g.kind) {
    case 'circle':
      return <circle cx={100} cy={100} r={g.r} />
    case 'ellipse':
      return <ellipse cx={100} cy={100} rx={g.rx} ry={g.ry} />
    case 'polygon':
      return <polygon points={g.points.map(pt).join(' ')} />
    case 'curve':
      return (
        <path
          d={`M${pt(g.start)} ${g.segments.map(s => `C ${s.map(pt).join(' ')}`).join(' ')} Z`}
        />
      )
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
      data-shape-form={form}
    >
      <g
        transform={`rotate(${turn} 100 100) translate(100 100) scale(${scale}) translate(-100 -100)`}
        fill={color}
        stroke="#111827"
        strokeWidth={SHAPE_STROKE_WIDTH / scale}
        strokeLinejoin="round"
      >
        <ShapePath shape={shape} form={form} />
      </g>
    </svg>
  )
}

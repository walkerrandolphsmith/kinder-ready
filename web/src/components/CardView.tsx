import type { CSSProperties } from 'react'

import type { Card, ScatterSpot } from '@/lib/cards'

import { Hands } from './Hand'
import { ShapeSvg } from './ShapeSvg'

/**
 * The child's side of a card: one large item and nothing else. Answers and
 * labels are never rendered here (aria labels stay generic too), so nothing
 * on screen gives the answer away.
 */
export function CardView({ card }: { card: Card }) {
  return (
    <div
      key={card.id}
      className="card-enter flex h-full w-full items-center justify-center"
      data-test="card"
      data-category={card.category}
      data-variant={card.variant}
      data-item={card.itemId}
      data-font={card.font}
      data-shape-form={card.shapeForm}
    >
      <CardContentView card={card} />
    </div>
  )
}

function CardContentView({ card }: { card: Card }) {
  const c = card.content
  const font = card.font ? `card-font-${card.font}` : ''
  switch (c.kind) {
    case 'letter':
      return c.show === 'pair' ? (
        <span className={`glyph ${font} glyph-pair`}>
          {c.upper}
          {c.lower}
        </span>
      ) : (
        <span className={`glyph ${font} glyph-single`}>
          {c.show === 'upper' ? c.upper : c.lower}
        </span>
      )
    case 'letter-picture':
      return (
        <div className="letter-picture">
          <span className={`glyph ${font}`}>
            {c.upper}
            {c.lower}
          </span>
          <span className="picture emoji" role="img" aria-label="A picture">
            {c.emoji}
          </span>
        </div>
      )
    case 'numeral':
      return <span className={`glyph ${font} glyph-number`}>{c.n}</span>
    case 'fingers':
      return <Hands n={c.n} />
    case 'objects':
      return <ObjectRows n={c.n} emoji={c.emoji} />
    case 'scatter':
      return (
        <Scatter
          emoji={c.emoji}
          spots={c.spots}
          columns={c.columns}
          rows={c.rows}
        />
      )
    case 'shape':
      return (
        <ShapeSvg
          shape={c.shape}
          color={c.color}
          turn={c.turn}
          scale={c.scale}
          {...(c.form ? { form: c.form } : {})}
        />
      )
    case 'word':
      return c.picture ? (
        <div className="flex flex-col items-center justify-center gap-[5cqh]">
          <span
            className={`glyph ${font} glyph-word-with-picture`}
            style={{ '--len': c.word.length } as CSSProperties}
          >
            {c.word}
          </span>
          <span
            className="emoji text-[min(30cqh,30cqw)]"
            role="img"
            aria-label="A picture"
          >
            {c.picture}
          </span>
        </div>
      ) : (
        <span
          className={`glyph ${font} glyph-word`}
          style={{ '--len': c.word.length } as CSSProperties}
        >
          {c.word}
        </span>
      )
    default:
      return null
  }
}

/** Like items in rows of five, with a gap after each ten, like a ten frame. */
function ObjectRows({ n, emoji }: { n: number; emoji: string }) {
  const rows = Array.from({ length: Math.ceil(n / 5) }, (_, r) =>
    Math.min(5, n - r * 5),
  )
  const columns = Math.min(n, 5)
  const rowCount = rows.length + (rows.length > 2 ? 0.5 : 0)
  const size = `min(${70 / columns}cqw, ${74 / rowCount}cqh, 30cqmin)`
  return (
    <div
      className="flex flex-col items-center"
      role="img"
      aria-label="A group of objects"
      data-count={n}
    >
      {rows.map((count, r) => (
        <div
          key={r}
          className="flex justify-center"
          style={{ marginTop: r === 2 ? `calc(${size} * 0.5)` : undefined }}
        >
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              className="emoji text-center"
              style={{ fontSize: size, width: `calc(${size} * 1.25)` }}
              data-object
            >
              {emoji}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function Scatter({
  emoji,
  spots,
  columns,
  rows,
}: {
  emoji: string
  spots: ScatterSpot[]
  columns: number
  rows: number
}) {
  const cell = `min(${92 / columns}cqw, ${92 / rows}cqh)`
  return (
    <div
      className="relative h-[92%] w-[92%]"
      role="img"
      aria-label="A group of objects"
      data-count={spots.length}
    >
      {spots.map((s, i) => (
        <span
          key={i}
          className="emoji absolute"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            fontSize: `calc(${cell} * ${0.62 * s.scale})`,
            transform: `translate(-50%, -50%) rotate(${s.turn}deg)`,
          }}
          data-object
        >
          {emoji}
        </span>
      ))}
    </div>
  )
}

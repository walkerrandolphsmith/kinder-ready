import type { Category, Variant } from '@/content/categories'

import { Hand } from './Hand'

/** A small picture of what a card style looks like, for its setup tile. */
export function VariantPreview({
  category,
  variant,
}: {
  category: Category
  variant: Variant
}) {
  const text = 'text-4xl leading-none font-bold'
  const emoji = 'emoji text-2xl leading-none'
  switch (`${category}:${variant}`) {
    case 'letters:pair':
      return <span className={text}>Aa</span>
    case 'letters:upper':
      return <span className={text}>A</span>
    case 'letters:lower':
      return <span className={text}>a</span>
    case 'letters:picture':
      return (
        <span className="flex items-center gap-2">
          <span className={text}>Aa</span>
          <span className="emoji text-3xl leading-none">🍎</span>
        </span>
      )
    case 'numbers:numeral':
      return <span className={text}>7</span>
    case 'numbers:fingers':
      return <Hand up={3} className="h-12 w-12" />
    case 'numbers:objects':
      return <span className={emoji}>🍎🍎🍎</span>
    case 'counting:scattered':
      return (
        <span className="relative block h-12 w-20" aria-hidden="true">
          {[
            [4, 2],
            [44, 0],
            [24, 22],
            [62, 26],
            [2, 30],
          ].map(([x, y], i) => (
            <span
              key={i}
              className="emoji absolute text-lg leading-none"
              style={{ left: x, top: y }}
            >
              🐞
            </span>
          ))}
        </span>
      )
    case 'counting:rows':
      return (
        <span className="flex flex-col text-lg leading-none">
          <span className="emoji">⭐⭐⭐⭐⭐</span>
          <span className="emoji">⭐⭐</span>
        </span>
      )
    case 'shapes:shape':
      return (
        <svg viewBox="0 0 96 48" className="h-12 w-24" aria-hidden="true">
          <polygon
            points="4,44 24,6 44,44"
            fill="#15803d"
            stroke="#111827"
            strokeWidth={3}
          />
          <circle
            cx={70}
            cy={26}
            r={18}
            fill="#1d4ed8"
            stroke="#111827"
            strokeWidth={3}
          />
        </svg>
      )
    case 'sight:word':
      return <span className={text}>the</span>
    case 'sight:picture':
      return (
        <span className="flex items-center gap-2">
          <span className={text}>red</span>
          <span className="emoji text-3xl leading-none">🔴</span>
        </span>
      )
    default:
      return null
  }
}

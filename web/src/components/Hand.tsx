/**
 * A hand drawn in SVG, palm toward the child, holding up 0–5 fingers. Fingers
 * go up in the usual counting order: index, middle, ring, pinky, then thumb.
 */

const SKIN = '#f6c89f'
const LINE = '#8a5a3b'

type Finger = { x: number; width: number; top: number }

// x and width of each finger, and how high its tip reaches when held up.
const FINGERS: Finger[] = [
  { x: 60, width: 30, top: 34 }, // index
  { x: 93, width: 30, top: 18 }, // middle
  { x: 126, width: 30, top: 32 }, // ring
  { x: 159, width: 26, top: 62 }, // pinky
]

export function Hand({
  up,
  mirrored = false,
  className,
}: {
  up: number
  mirrored?: boolean
  className?: string
}) {
  const raised = Math.max(0, Math.min(5, up))
  const thumbUp = raised === 5
  return (
    <svg
      viewBox="-40 0 300 300"
      className={className}
      aria-hidden="true"
      data-fingers={raised}
    >
      {/* The box is wider than the hand (x from -40 to 260) so the thumb fits,
          and symmetric about x = 110 so a mirrored hand fits too. */}
      <g
        transform={mirrored ? 'translate(220 0) scale(-1 1)' : undefined}
        fill={SKIN}
        stroke={LINE}
        strokeWidth={5}
        strokeLinejoin="round"
      >
        {/* Wrist */}
        <rect x={82} y={228} width={78} height={62} rx={14} />
        {/* Raised fingers sit behind the palm. */}
        {FINGERS.map((f, i) =>
          i < raised ? (
            <rect
              key={i}
              x={f.x}
              y={f.top}
              width={f.width}
              height={170 - f.top}
              rx={f.width / 2}
              data-finger="up"
            />
          ) : null,
        )}
        {/* Thumb, held out to the side. Its base tucks under the palm. */}
        {thumbUp ? (
          <rect
            x={40}
            y={110}
            width={34}
            height={120}
            rx={17}
            transform="rotate(-38 70 215)"
            data-finger="up"
          />
        ) : null}
        {/* Palm */}
        <rect x={56} y={128} width={132} height={122} rx={40} />
        {/* Folded fingers curl down over the top of the palm. */}
        {FINGERS.map((f, i) =>
          i >= raised ? (
            <rect
              key={i}
              x={f.x}
              y={122}
              width={f.width}
              height={46}
              rx={f.width / 2}
            />
          ) : null,
        )}
        {/* A folded thumb lies across the palm. */}
        {thumbUp ? null : (
          <rect
            x={58}
            y={176}
            width={92}
            height={32}
            rx={16}
            transform="rotate(-12 58 192)"
          />
        )}
      </g>
    </svg>
  )
}

/** 0–10 as hands: one hand up to 5, a full hand plus another for 6–10. */
export function Hands({ n }: { n: number }) {
  const hands = n <= 5 ? [n] : [5, n - 5]
  return (
    <div
      className="flex h-full w-full items-center justify-center gap-[4cqw]"
      role="img"
      aria-label="Hands holding up fingers"
    >
      {hands.map((up, i) => (
        <Hand
          key={i}
          up={up}
          mirrored={hands.length === 2 && i === 0}
          className={
            hands.length === 2
              ? 'h-[78cqh] max-w-[46cqw]'
              : 'h-[78cqh] max-w-[80cqw]'
          }
        />
      ))}
    </div>
  )
}

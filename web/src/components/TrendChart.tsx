'use client'

import { useState } from 'react'

import { accuracy, type SessionPoint, type Tally } from '@/lib/stats'

function percent(t: Tally): string {
  const a = accuracy(t)
  return a === null ? '–' : `${Math.round(a * 100)}%`
}

function formatDate(at: number): string {
  return new Date(at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

/** Accuracy of each session as one bar, newest on the right. */
export function TrendChart({ points }: { points: SessionPoint[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const shown = points.slice(-20)
  const width = 640
  const height = 220
  const left = 40
  const bottom = 28
  const top = 12
  const plotH = height - top - bottom
  const slot = shown.length ? (width - left) / shown.length : 0
  const barW = Math.max(6, Math.min(36, slot - 2))
  const active = hover === null ? null : shown[hover]

  return (
    <section aria-labelledby="trend-heading" className="flex flex-col gap-3">
      <h2 id="trend-heading" className="text-2xl font-bold">
        Accuracy by session
      </h2>
      {shown.length === 0 ? (
        <p>No sessions with answers yet.</p>
      ) : (
        <div className="rounded-3xl bg-white p-4 shadow-sm" data-test="trend">
          <p className="h-6 text-base" aria-live="polite">
            {active
              ? `${formatDate(active.startedAt)}: ${percent(active)} correct (${active.correct} of ${active.answered})`
              : `Last ${shown.length} session${shown.length === 1 ? '' : 's'}. Tap a bar for details.`}
          </p>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label="Bar chart of accuracy for each session. The table below has the same data."
          >
            {[0, 50, 100].map(v => {
              const y = top + plotH * (1 - v / 100)
              return (
                <g key={v}>
                  <line
                    x1={left}
                    x2={width}
                    y1={y}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeWidth={1}
                  />
                  <text
                    x={left - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={12}
                    fill="#4b5563"
                  >
                    {v}%
                  </text>
                </g>
              )
            })}
            {shown.map((p, i) => {
              const a = accuracy(p) ?? 0
              const h = Math.max(2, plotH * a)
              // Round only the top corners, as far as the bar allows.
              const r = Math.min(4, h / 2, barW / 2)
              const x = left + slot * i + (slot - barW) / 2
              return (
                <g
                  key={p.sessionId}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => setHover(i)}
                >
                  {/* A full-height hit target, wider than the bar. */}
                  <rect
                    x={left + slot * i}
                    y={top}
                    width={slot}
                    height={plotH}
                    fill="transparent"
                  />
                  <path
                    d={`M${x},${top + plotH} v${-(h - r)} q0,${-r} ${r},${-r} h${barW - 2 * r} q${r},0 ${r},${r} v${h - r} z`}
                    fill={hover === i ? '#2449ad' : '#2f5bd3'}
                  />
                </g>
              )
            })}
            <line
              x1={left}
              x2={width}
              y1={top + plotH}
              y2={top + plotH}
              stroke="#9ca3af"
              strokeWidth={1}
            />
            {shown.length > 0 ? (
              <>
                <text x={left} y={height - 8} fontSize={12} fill="#4b5563">
                  {formatDate(shown[0]!.startedAt)}
                </text>
                <text
                  x={width}
                  y={height - 8}
                  fontSize={12}
                  fill="#4b5563"
                  textAnchor="end"
                >
                  {formatDate(shown[shown.length - 1]!.startedAt)}
                </text>
              </>
            ) : null}
          </svg>
          <details className="mt-2 text-base">
            <summary className="cursor-pointer font-bold">
              Show as a table
            </summary>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr>
                  <th className="py-1">Session</th>
                  <th className="py-1 text-right">Correct</th>
                  <th className="py-1 text-right">Answers</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(p => (
                  <tr key={p.sessionId} className="border-t border-gray-100">
                    <td className="py-1">{formatDate(p.startedAt)}</td>
                    <td className="py-1 text-right tabular-nums">
                      {percent(p)}
                    </td>
                    <td className="py-1 text-right tabular-nums">
                      {p.answered}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      )}
    </section>
  )
}

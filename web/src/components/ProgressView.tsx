'use client'

import { useMemo, useState } from 'react'

import {
  CATEGORIES,
  type Category,
  CATEGORY_INFO,
  variantInfo,
} from '@/content/categories'
import { CARD_FONT_LABELS } from '@/content/fonts'
import { getItem, ITEMS_BY_CATEGORY } from '@/lib/items'
import { MASTERY_RULE_TEXT, type MasteryStatus } from '@/lib/mastery'
import {
  accuracy,
  categorySummary,
  itemFontTallies,
  itemShapeFormTallies,
  type ItemStat,
  itemStats,
  itemVariantTallies,
  sessionTrend,
  type Tally,
} from '@/lib/stats'
import type { Attempt } from '@/lib/storage'
import { useStore } from '@/lib/store'

import { TrendChart } from './TrendChart'

export const STATUS_STYLE: Record<
  MasteryStatus,
  { label: string; icon: string; className: string }
> = {
  mastered: { label: 'Mastered', icon: '✓', className: 'bg-status-mastered' },
  learning: { label: 'Learning', icon: '◐', className: 'bg-status-learning' },
  'needs-work': {
    label: 'Needs work',
    icon: '!',
    className: 'bg-status-needs-work',
  },
  new: { label: 'Not tried', icon: '·', className: 'bg-status-new' },
}

const STATUS_ORDER: MasteryStatus[] = [
  'mastered',
  'learning',
  'needs-work',
  'new',
]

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

export function ProgressView() {
  const { data, loaded } = useStore()
  const stats = useMemo(() => itemStats(data.attempts), [data.attempts])
  const trend = useMemo(
    () => sessionTrend(data.sessions, data.attempts),
    [data.sessions, data.attempts],
  )

  if (loaded && data.attempts.length === 0)
    return (
      <div
        className="flex flex-col gap-4"
        data-test="progress"
        data-loaded={loaded}
      >
        <h1 className="text-3xl font-bold">Progress</h1>
        <p className="text-lg" data-test="progress-empty">
          No answers yet. Finish a practice session and progress shows up here.
        </p>
        <MasteryRule />
      </div>
    )

  return (
    <div
      className="flex flex-col gap-8"
      data-test="progress"
      data-loaded={loaded}
    >
      <h1 className="text-3xl font-bold">Progress</h1>

      <section
        aria-labelledby="overview-heading"
        className="flex flex-col gap-3"
      >
        <h2 id="overview-heading" className="text-2xl font-bold">
          By category
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(category => (
            <CategoryCard
              key={category}
              category={category}
              attempts={data.attempts}
              stats={stats}
            />
          ))}
        </div>
        <MasteryRule />
      </section>

      <TrendChart points={trend} />

      <section aria-labelledby="items-heading" className="flex flex-col gap-4">
        <h2 id="items-heading" className="text-2xl font-bold">
          Every item
        </h2>
        <Legend />
        {CATEGORIES.map(category => (
          <ItemGrid
            key={category}
            category={category}
            stats={stats}
            attempts={data.attempts}
          />
        ))}
      </section>
    </div>
  )
}

function MasteryRule() {
  return (
    <div
      className="rounded-2xl bg-white p-4 text-base shadow-sm"
      data-test="mastery-rule"
    >
      <p className="font-bold">How status is worked out</p>
      <ul className="mt-1 list-disc pl-6">
        {STATUS_ORDER.map(s => (
          <li key={s}>{MASTERY_RULE_TEXT[s]}</li>
        ))}
      </ul>
      <p className="mt-1 text-muted">
        Status uses every card style together. Skipped cards do not count.
      </p>
    </div>
  )
}

function CategoryCard({
  category,
  attempts,
  stats,
}: {
  category: Category
  attempts: Attempt[]
  stats: Map<string, ItemStat>
}) {
  const summary = categorySummary(category, attempts, stats)
  const info = CATEGORY_INFO[category]
  const total = ITEMS_BY_CATEGORY[category].length
  return (
    <article
      className="flex flex-col gap-3 rounded-3xl bg-white p-4 shadow-sm"
      data-test={`category-summary-${category}`}
    >
      <h3 className="flex items-center gap-2 text-xl font-bold">
        <span aria-hidden="true" className="emoji">
          {info.emoji}
        </span>
        {info.label}
      </h3>
      <p className="text-base">
        <span className="text-3xl font-bold" data-test="accuracy">
          {percent(summary)}
        </span>{' '}
        correct · <span data-test="attempts">{summary.answered}</span> answers
      </p>
      {/* Status counts as one bar, labeled underneath. */}
      <div
        className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        {STATUS_ORDER.map(s =>
          summary.counts[s] > 0 ? (
            <div
              key={s}
              className={STATUS_STYLE[s].className}
              style={{ flexGrow: summary.counts[s] }}
            />
          ) : null,
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-3 text-sm">
        {STATUS_ORDER.map(s => (
          <div key={s} className="flex justify-between gap-2">
            <dt>
              <span aria-hidden="true">{STATUS_STYLE[s].icon} </span>
              {STATUS_STYLE[s].label}
            </dt>
            <dd className="font-bold tabular-nums" data-test={`count-${s}`}>
              {summary.counts[s]}/{total}
            </dd>
          </div>
        ))}
      </dl>
      <table className="w-full text-sm" data-test="variant-table">
        <caption className="text-left font-bold">By card style</caption>
        <thead className="sr-only">
          <tr>
            <th>Card style</th>
            <th>Correct</th>
            <th>Answers</th>
          </tr>
        </thead>
        <tbody>
          {summary.variants.map(({ variant, tally }) => (
            <tr key={variant} className="border-t border-gray-100">
              <td className="py-1">{variantInfo(category, variant).label}</td>
              <td className="py-1 text-right font-bold tabular-nums">
                {percent(tally)}
              </td>
              <td className="py-1 pl-2 text-right text-muted tabular-nums">
                {tally.answered}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-3 text-base" aria-label="Legend">
      {STATUS_ORDER.map(s => (
        <li key={s} className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold ${STATUS_STYLE[s].className}`}
            aria-hidden="true"
          >
            {STATUS_STYLE[s].icon}
          </span>
          {STATUS_STYLE[s].label}
        </li>
      ))}
    </ul>
  )
}

function ItemGrid({
  category,
  stats,
  attempts,
}: {
  category: Category
  stats: Map<string, ItemStat>
  attempts: Attempt[]
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const items = ITEMS_BY_CATEGORY[category]
  const selectedItem = selected ? getItem(selected) : undefined
  const selectedStat = selected ? stats.get(selected) : undefined
  const wide = category === 'sight' || category === 'shapes'
  return (
    <div className="flex flex-col gap-2" data-test={`item-grid-${category}`}>
      <h3 className="text-xl font-bold">{CATEGORY_INFO[category].label}</h3>
      <ul
        className={`grid gap-1.5 ${
          wide
            ? 'grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]'
            : 'grid-cols-[repeat(auto-fill,minmax(4rem,1fr))]'
        }`}
      >
        {items.map(item => {
          const stat = stats.get(item.id)
          const status = stat?.status ?? 'new'
          const style = STATUS_STYLE[status]
          const last = stat?.lastAt ? formatDate(stat.lastAt) : 'never'
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() =>
                  setSelected(selected === item.id ? null : item.id)
                }
                aria-pressed={selected === item.id}
                aria-label={`${item.label}: ${style.label}, last tried ${last}`}
                title={`${style.label} · last tried ${last}`}
                className={`flex min-h-16 w-full flex-col items-center justify-center rounded-xl px-1 py-1 text-ink ${style.className} ${
                  selected === item.id ? 'ring-4 ring-brand-600' : ''
                }`}
                data-test="item-cell"
                data-item={item.id}
                data-status={status}
              >
                <span className="text-lg leading-tight font-bold">
                  <span aria-hidden="true" className="mr-0.5 text-sm">
                    {style.icon}
                  </span>
                  {item.label}
                </span>
                <span className="text-xs leading-tight">
                  {stat?.lastAt ? formatDate(stat.lastAt) : '—'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {selectedItem ? (
        <div
          className="rounded-2xl bg-white p-4 text-base shadow-sm"
          data-test="item-detail"
        >
          <p className="font-bold">
            {selectedItem.label}:{' '}
            {STATUS_STYLE[selectedStat?.status ?? 'new'].label}
            {selectedStat
              ? ` · ${percent(selectedStat)} of ${selectedStat.answered} answers correct`
              : ''}
          </p>
          <ul className="mt-1">
            {itemVariantTallies(selectedItem.id, attempts).map(
              ({ variant, tally }) => (
                <li key={variant}>
                  {variantInfo(category, variant).label}: {percent(tally)} of{' '}
                  {tally.answered}
                </li>
              ),
            )}
          </ul>
          <FontBreakdown itemId={selectedItem.id} attempts={attempts} />
        </div>
      ) : null}
    </div>
  )
}

/** Accuracy by font, and by triangle form for the triangle. */
function FontBreakdown({
  itemId,
  attempts,
}: {
  itemId: string
  attempts: Attempt[]
}) {
  const fonts = itemFontTallies(itemId, attempts)
  const forms = itemShapeFormTallies(itemId, attempts)
  if (fonts.length === 0 && forms.length === 0) return null
  return (
    <>
      {fonts.length > 0 ? (
        <p className="mt-2 text-sm text-muted" data-test="font-breakdown">
          By font:{' '}
          {fonts
            .map(
              ({ font, tally }) =>
                `${CARD_FONT_LABELS[font]} ${percent(tally)} of ${tally.answered}`,
            )
            .join(' · ')}
        </p>
      ) : null}
      {forms.length > 0 ? (
        <p className="mt-2 text-sm text-muted" data-test="form-breakdown">
          By triangle form:{' '}
          {forms
            .map(
              ({ form, tally }) =>
                `${form} ${percent(tally)} of ${tally.answered}`,
            )
            .join(' · ')}
        </p>
      ) : null}
    </>
  )
}

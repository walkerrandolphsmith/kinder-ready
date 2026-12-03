'use client'

import { useMemo } from 'react'

import {
  type Category,
  CATEGORY_INFO,
  PRACTICE_CATEGORIES,
  type PracticeCategory,
  type Variant,
  variantInfo,
  VARIANTS,
} from '@/content/categories'
import { buildPool, type Flow, type Pool } from '@/lib/selection'
import { itemStats } from '@/lib/stats'
import { type FlowKind, SESSION_LENGTHS, type Settings } from '@/lib/storage'
import { updateSettings, useStore } from '@/lib/store'

import { FontPicker } from './FontPicker'
import { CheckBadge, tileClass } from './Tile'
import { VariantPreview } from './VariantPreview'

const FLOW_OPTIONS: {
  kind: FlowKind
  title: string
  text: string
  emoji: string
}[] = [
  {
    kind: 'categories',
    title: 'Pick categories',
    text: 'One category, or any mix, such as letters and numbers.',
    emoji: '🎯',
  },
  {
    kind: 'everything',
    title: 'Mix everything',
    text: 'Random cards from all five categories.',
    emoji: '🎲',
  },
  {
    kind: 'focus',
    title: 'Focus on tricky ones',
    text: 'Random cards from every category, using only items marked “learning” or “needs work”.',
    emoji: '🔍',
  },
]

/** Categories whose cards are text, so the font choice applies to them. */
const FONT_CATEGORIES: readonly Category[] = ['letters', 'numbers', 'sight']

export function flowFromSettings(settings: Settings): Flow {
  if (settings.flow === 'categories')
    return { kind: 'categories', categories: settings.categories }
  return { kind: settings.flow }
}

export function SetupScreen({ onStart }: { onStart: (pool: Pool) => void }) {
  const { data, loaded } = useStore()
  const { settings } = data
  const stats = useMemo(() => itemStats(data.attempts), [data.attempts])
  const pool = useMemo(
    () => buildPool(flowFromSettings(settings), stats, settings.variants),
    [settings, stats],
  )

  const toggleCategory = (category: PracticeCategory) => {
    const has = settings.categories.includes(category)
    updateSettings({
      categories: has
        ? settings.categories.filter(c => c !== category)
        : PRACTICE_CATEGORIES.filter(
            c => c === category || settings.categories.includes(c),
          ),
    })
  }

  const toggleVariant = (category: Category, variant: Variant) => {
    const current = settings.variants[category]
    const has = current.includes(variant)
    // Keep at least one style per category.
    if (has && current.length === 1) return
    const all = VARIANTS[category] as readonly Variant[]
    updateSettings({
      variants: {
        ...settings.variants,
        [category]: has
          ? current.filter(v => v !== variant)
          : all.filter(v => v === variant || current.includes(v)),
      },
    })
  }

  // Styles show only for the categories this session can use.
  const styleCategories: readonly PracticeCategory[] =
    settings.flow === 'categories' ? settings.categories : PRACTICE_CATEGORIES

  return (
    <div className="flex flex-col gap-8" data-test="setup" data-loaded={loaded}>
      <h1 className="text-3xl font-bold sm:text-4xl">Ready to practice?</h1>

      <section aria-labelledby="flow-heading" className="flex flex-col gap-3">
        <h2 id="flow-heading" className="text-xl font-bold">
          1. What to practice
        </h2>
        <div
          className="grid gap-3 sm:grid-cols-3"
          role="radiogroup"
          aria-labelledby="flow-heading"
        >
          {FLOW_OPTIONS.map(option => {
            const selected = settings.flow === option.kind
            return (
              <button
                key={option.kind}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => updateSettings({ flow: option.kind })}
                className={`${tileClass(selected)} flex min-h-16 flex-col justify-start pr-12`}
                data-test={`flow-${option.kind}`}
              >
                <CheckBadge selected={selected} />
                <span className="flex items-center gap-2 text-xl font-bold">
                  <span aria-hidden="true" className="emoji text-2xl">
                    {option.emoji}
                  </span>
                  {option.title}
                </span>
                <span className="mt-1 block text-base text-muted">
                  {option.text}
                </span>
              </button>
            )
          })}
        </div>

        {settings.flow === 'categories' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {PRACTICE_CATEGORIES.map(category => {
              const info = CATEGORY_INFO[category]
              const selected = settings.categories.includes(category)
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(category)}
                  className={`${tileClass(selected)} flex min-h-28 flex-col items-start pr-10`}
                  data-test={`category-${category}`}
                >
                  <CheckBadge selected={selected} />
                  <span aria-hidden="true" className="emoji text-3xl">
                    {info.emoji}
                  </span>
                  <span className="mt-1 text-lg font-bold">{info.label}</span>
                  <span className="text-sm text-muted">{info.description}</span>
                </button>
              )
            })}
          </div>
        ) : null}

        {pool.notice ? (
          <p
            className="rounded-2xl bg-amber-50 p-4 text-base"
            role="status"
            data-test="pool-notice"
          >
            {pool.notice}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="length-heading" className="flex flex-col gap-3">
        <h2 id="length-heading" className="text-xl font-bold">
          2. How many cards
        </h2>
        <div
          className="flex gap-3"
          role="radiogroup"
          aria-labelledby="length-heading"
        >
          {SESSION_LENGTHS.map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={settings.sessionLength === n}
              onClick={() => updateSettings({ sessionLength: n })}
              className={`${tileClass(settings.sessionLength === n)} min-h-16 min-w-28 pr-10 text-center text-2xl font-bold`}
              data-test={`length-${n}`}
            >
              <CheckBadge selected={settings.sessionLength === n} />
              {n}
            </button>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="styles-heading"
        className="flex flex-col gap-1"
        data-test="card-styles"
      >
        <h2 id="styles-heading" className="text-xl font-bold">
          3. Card styles{' '}
          <span className="text-base font-normal text-muted">
            (all on by default, mixed at random)
          </span>
        </h2>
        <p className="text-base text-muted">
          Tap a style to turn it on or off. Each category keeps at least one.
        </p>
        <div className="mt-3 flex flex-col gap-5">
          {styleCategories.map(category => (
            <fieldset key={category}>
              <legend className="text-lg font-bold">
                {CATEGORY_INFO[category].label}
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {(VARIANTS[category] as readonly Variant[]).map(variant => {
                  const checked = settings.variants[category].includes(variant)
                  const onlyOne =
                    checked && settings.variants[category].length === 1
                  return (
                    <button
                      key={variant}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-disabled={onlyOne || undefined}
                      title={
                        onlyOne
                          ? 'Each category keeps at least one style'
                          : undefined
                      }
                      onClick={() => toggleVariant(category, variant)}
                      className={`${tileClass(checked)} flex min-h-28 flex-col items-start justify-between gap-3 pr-11`}
                      data-test={`variant-${category}-${variant}`}
                    >
                      <CheckBadge selected={checked} />
                      <span className="flex min-h-12 items-center">
                        <VariantPreview category={category} variant={variant} />
                      </span>
                      <span className="text-base font-bold">
                        {variantInfo(category, variant).label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>
        {styleCategories.some(c => FONT_CATEGORIES.includes(c)) ? (
          <FontPicker value={settings.font} />
        ) : null}
      </section>

      <div
        className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-4 bg-paper/95 px-4 py-3 backdrop-blur"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
      >
        <button
          type="button"
          onClick={() => onStart(pool)}
          disabled={!loaded || pool.items.length === 0}
          className="min-h-20 rounded-full bg-brand-600 px-12 text-3xl font-bold text-white shadow-lg hover:bg-brand-700 disabled:opacity-40"
          data-test="start"
        >
          Start ▶
        </button>
        {loaded && pool.items.length === 0 ? (
          <p className="text-base text-incorrect" role="status">
            Pick at least one category to start.
          </p>
        ) : null}
      </div>
    </div>
  )
}

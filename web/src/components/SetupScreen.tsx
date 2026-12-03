'use client'

import { useMemo } from 'react'

import {
  CATEGORIES,
  type Category,
  CATEGORY_INFO,
  type Variant,
  variantInfo,
  VARIANTS,
} from '@/content/categories'
import { buildPool, type Flow, type Pool } from '@/lib/selection'
import { itemStats } from '@/lib/stats'
import { type FlowKind, SESSION_LENGTHS, type Settings } from '@/lib/storage'
import { updateSettings, useStore } from '@/lib/store'

import { FontPicker } from './FontPicker'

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

export function flowFromSettings(settings: Settings): Flow {
  if (settings.flow === 'categories')
    return { kind: 'categories', categories: settings.categories }
  return { kind: settings.flow }
}

function choiceClass(selected: boolean) {
  return `rounded-3xl border-4 p-4 text-left transition-colors ${
    selected
      ? 'border-brand-600 bg-brand-50'
      : 'border-transparent bg-white hover:border-brand-100'
  } shadow-sm`
}

export function SetupScreen({ onStart }: { onStart: (pool: Pool) => void }) {
  const { data, loaded } = useStore()
  const { settings } = data
  const stats = useMemo(() => itemStats(data.attempts), [data.attempts])
  const pool = useMemo(
    () => buildPool(flowFromSettings(settings), stats, settings.variants),
    [settings, stats],
  )

  const toggleCategory = (category: Category) => {
    const has = settings.categories.includes(category)
    updateSettings({
      categories: has
        ? settings.categories.filter(c => c !== category)
        : CATEGORIES.filter(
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

  const styleCategories =
    settings.flow === 'categories' ? settings.categories : CATEGORIES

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
                className={`${choiceClass(selected)} flex flex-col justify-start`}
                data-test={`flow-${option.kind}`}
              >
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
            {CATEGORIES.map(category => {
              const info = CATEGORY_INFO[category]
              const selected = settings.categories.includes(category)
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(category)}
                  className={`${choiceClass(selected)} flex min-h-28 flex-col items-start`}
                  data-test={`category-${category}`}
                >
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
              className={`${choiceClass(settings.sessionLength === n)} min-w-24 text-center text-2xl font-bold`}
              data-test={`length-${n}`}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <details
        className="rounded-3xl bg-white p-4 shadow-sm"
        data-test="card-styles"
      >
        <summary className="cursor-pointer text-xl font-bold">
          Card styles{' '}
          <span className="text-base font-normal text-muted">
            (all on by default, mixed at random)
          </span>
        </summary>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {styleCategories.map(category => (
            <fieldset key={category}>
              <legend className="text-lg font-bold">
                {CATEGORY_INFO[category].label}
              </legend>
              {(VARIANTS[category] as readonly Variant[]).map(variant => {
                const checked = settings.variants[category].includes(variant)
                const onlyOne =
                  checked && settings.variants[category].length === 1
                return (
                  <label
                    key={variant}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-base"
                  >
                    <input
                      type="checkbox"
                      className="h-6 w-6 accent-brand-600"
                      checked={checked}
                      disabled={onlyOne}
                      onChange={() => toggleVariant(category, variant)}
                      data-test={`variant-${category}-${variant}`}
                    />
                    {variantInfo(category, variant).label}
                  </label>
                )
              })}
            </fieldset>
          ))}
        </div>
        <FontPicker value={settings.font} />
      </details>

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

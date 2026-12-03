import {
  BACKSTAGE_SECTIONS,
  DIFFICULTY_RULES,
  type InApp,
  KINDERGARTEN_ENTRY,
  KINDERGARTEN_IN_APP,
  SCORING_GUIDANCE,
  SPEECH_AGES,
  SPEECH_NOTE,
  TEACHING_ORDER,
  TERMS,
} from '@/content/backstage'

const sectionClass =
  'flex scroll-mt-4 flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm sm:p-6'
const cardClass = 'flex flex-col gap-2 rounded-2xl border-2 border-gray-200 p-4'

function sectionTitle(id: string) {
  return BACKSTAGE_SECTIONS.find(s => s.id === id)?.title ?? id
}

function Examples({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Examples">
      {items.map(item => (
        <li
          key={item}
          className="rounded-full bg-brand-50 px-3 py-1 text-lg font-bold text-brand-700"
        >
          {item}
        </li>
      ))}
    </ul>
  )
}

function InAppNote({ inApp }: { inApp: InApp }) {
  return (
    <div
      className="flex flex-col gap-2 rounded-2xl bg-green-50 p-3 text-base"
      data-test="in-app"
    >
      <p>
        <span className="font-bold">In the app: </span>
        {inApp.note}
      </p>
      {inApp.words ? (
        <ul className="flex flex-wrap gap-2" aria-label="Sight words">
          {inApp.words.map(word => (
            <li
              key={word}
              className="rounded-full bg-white px-3 py-1 text-lg font-bold"
            >
              {word}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** Reading terms and teaching order for the parent. Static content only. */
export function BackstageView() {
  return (
    <div className="flex flex-col gap-6" data-test="backstage">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold sm:text-4xl">Backstage</h1>
        <p className="text-lg text-muted">
          This page is for you, not the child. It explains the words teachers
          use for early reading. It also shows the usual order to teach sounds
          in.
        </p>
      </div>

      <nav aria-label="Backstage sections">
        <ul className="flex flex-wrap gap-2">
          {BACKSTAGE_SECTIONS.map(section => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="flex min-h-12 items-center rounded-full border-4 border-brand-600 px-5 text-lg font-bold text-brand-700 hover:bg-brand-50"
                data-test={`backstage-link-${section.id}`}
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section
        id="terms"
        aria-labelledby="terms-heading"
        className={sectionClass}
        data-test="backstage-terms"
      >
        <h2 id="terms-heading" className="text-2xl font-bold">
          {sectionTitle('terms')}
        </h2>
        <dl className="grid gap-3 md:grid-cols-2">
          {TERMS.map(term => (
            <div
              key={term.id}
              className={cardClass}
              data-test={`term-${term.id}`}
            >
              <dt className="text-xl font-bold">
                {term.term}
                {term.aka ? (
                  <span className="font-normal text-muted"> ({term.aka})</span>
                ) : null}
              </dt>
              <dd className="flex flex-col gap-2">
                <p className="text-base">{term.definition}</p>
                <Examples items={term.examples} />
                {term.inApp ? <InAppNote inApp={term.inApp} /> : null}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        id="teaching-order"
        aria-labelledby="teaching-order-heading"
        className={sectionClass}
        data-test="backstage-teaching-order"
      >
        <h2 id="teaching-order-heading" className="text-2xl font-bold">
          {sectionTitle('teaching-order')}
        </h2>
        <p className="text-base text-muted">
          Most curricula teach sounds in this order. Each step builds on the one
          before it.
        </p>
        <ol className="flex flex-col gap-3">
          {TEACHING_ORDER.map((step, i) => (
            <li key={step.title} className={`${cardClass} flex-row gap-4`}>
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white"
              >
                {i + 1}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-xl font-bold">{step.title}</h3>
                <p className="text-base">{step.detail}</p>
                <Examples items={step.examples} />
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-2 rounded-2xl bg-amber-50 p-4">
          <h3 className="text-xl font-bold">At kindergarten entry</h3>
          {KINDERGARTEN_ENTRY.map(line => (
            <p key={line} className="text-base">
              {line}
            </p>
          ))}
        </div>
        <InAppNote inApp={KINDERGARTEN_IN_APP} />
      </section>

      <section
        id="difficulty"
        aria-labelledby="difficulty-heading"
        className={sectionClass}
        data-test="backstage-difficulty"
      >
        <h2 id="difficulty-heading" className="text-2xl font-bold">
          {sectionTitle('difficulty')}
        </h2>
        <p className="text-base text-muted">
          Use these rules to decide if one sound is more advanced than another.
        </p>
        <ul className="grid gap-3 md:grid-cols-2">
          {DIFFICULTY_RULES.map(rule => (
            <li key={rule.title} className={cardClass}>
              <h3 className="text-xl font-bold">{rule.title}</h3>
              <p className="text-base">{rule.detail}</p>
              {rule.examples ? <Examples items={rule.examples} /> : null}
              {rule.inApp ? <InAppNote inApp={rule.inApp} /> : null}
            </li>
          ))}
        </ul>
      </section>

      <section
        id="speech"
        aria-labelledby="speech-heading"
        className={sectionClass}
        data-test="backstage-speech"
      >
        <h2 id="speech-heading" className="text-2xl font-bold">
          {sectionTitle('speech')}
        </h2>
        <p className="text-base text-muted">
          Most children say these sounds clearly by about these ages.{' '}
          {SPEECH_NOTE}
        </p>
        <table className="w-full border-separate border-spacing-y-2 text-left">
          <thead>
            <tr>
              <th scope="col" className="pr-4 text-base text-muted">
                Age
              </th>
              <th scope="col" className="text-base text-muted">
                Sounds
              </th>
            </tr>
          </thead>
          <tbody>
            {SPEECH_AGES.map(row => (
              <tr key={row.age} data-test="speech-age">
                <th
                  scope="row"
                  className="pr-4 align-top text-xl font-bold whitespace-nowrap"
                >
                  {row.age}
                </th>
                <td>
                  <Examples items={row.sounds} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div
          className="flex flex-col gap-2 rounded-2xl border-4 border-brand-600 p-4"
          data-test="scoring-guidance"
        >
          <h3 className="text-xl font-bold">How to score</h3>
          {SCORING_GUIDANCE.map(line => (
            <p key={line} className="text-lg">
              {line}
            </p>
          ))}
        </div>
      </section>
    </div>
  )
}

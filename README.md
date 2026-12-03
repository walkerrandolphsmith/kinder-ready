# kinder-ready

Kinder Ready is a flash-card app for kindergarten entrance exam practice. A parent holds a tablet facing the child, the child answers out loud, and the parent taps **Correct** or **Incorrect**. The app tracks which letters, numbers, counts, shapes and sight words the child knows and which need more practice.

There is no backend and there are no accounts. All data stays in the browser's localStorage, and the site is a static export, so hosting costs nothing.

<p>
  <img src="docs/screenshots/setup-landscape.jpg" alt="The setup screen" width="49%">
  <img src="docs/screenshots/card-letters-picture-landscape.jpg" alt="A letter card with a picture" width="49%">
</p>

More screenshots, at iPad portrait and landscape sizes, are in [`docs/screenshots`](docs/screenshots).

## Getting Started

```
nvm use 26.13.1 # must match "engines.node" in the root package.json
npm install -g corepack@0.36.0 # Node 25 and later do not include Corepack
corepack enable
yarn
```

Corepack installs the Yarn version that `packageManager` in the root `package.json` names (Yarn 3.6.3). The same release is committed in `.yarn/releases`, so `yarn` also works where Corepack is not enabled, such as on Vercel.

To start the development server:

```
yarn workspace web dev
```

## What it covers

| Category    | Items                                                      | Card styles                                                                 |
| ----------- | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| Letters     | A–Z                                                        | Upper and lower together (Aa), uppercase only, lowercase only, letter with a picture |
| Numbers     | 0–20                                                       | Numeral, fingers on drawn hands (0–10), a row of like items (1–10)          |
| Counting    | 1–20 objects                                               | Scattered, in rows of five                                                  |
| Shapes      | circle, square, triangle, rectangle, oval, star, heart, diamond, pentagon, trapezoid, hexagon, octagon | Size, color and turn vary, so the child learns the shape and not one picture. A triangle card shows an equilateral, isosceles or scalene triangle at random |
| Sight words | 50 words: the Dolch pre-primer list plus 10 primer words   | Word alone, word with a picture (only for words a picture can show)        |

The triangle stays one tracked item, so its mastery is not split by form.

Letters, numerals and sight words rotate among three legible fonts: Andika and Atkinson Hyperlegible (sans serif) and Literata (serif). They cover both the single-story and double-story "a". `web/src/content/fonts.ts` explains the choice. Under **Card styles**, **Font** keeps the mix (the default) or pins every one of these cards to one font. Each option shows a sample in its own font, and the choice is saved with the other settings.

The content is in `web/src/content`. `letterPictures.ts` maps each letter to its picture word and emoji, and says why Q and X have no picture.

### Practice flows

- **Pick categories**: one category, or any mix.
- **Mix everything**: random cards from all five categories.
- **Focus on tricky ones**: random cards from items marked "learning" or "needs work". With fewer than 3 such items, the session mixes all categories and says so.

**Card styles** is always open on the setup screen, with one large tile per style for each selected category. Each tile shows a small preview of its style and a check mark when it is on. Tap a tile to turn the style on or off; each category keeps at least one. The styles that stay on are mixed at random.

### During a session

Only **Incorrect** (left) and **Correct** (right) sit under the card, with an empty gap between them so a mis-tap is unlikely. **More**, in the top-right corner, opens a menu with the card actions (**Skip this card**, **Peek at the answer**, **Undo last mark**) and, below a divider, **End session**. Ending asks first once any card is marked. The menu closes after an action, or with its close button, Escape, or a tap outside it.

### How cards are picked

`web/src/lib/selection.ts` gives each item a weight. New items and items with low recent accuracy weigh more, so they come up more often. A category is picked first (by the mean weight of its items), then an item within it. The same item never shows twice in a row.

### Mastery

An item's status comes from its last 4 answers, across all card styles. Skips do not count.

- **Mastered**: at least 3 of the last 4 correct.
- **Needs work**: fewer than half correct.
- **Learning**: anything else that has been tried.

The Progress page shows accuracy and status counts for each category, accuracy by card style, a grid of every item colored by status with its last-tried date, and accuracy for each session. Tap an item for its accuracy by card style and by font.

### Data

Everything is saved under one localStorage key, `kinder-ready`, as versioned JSON (`web/src/lib/storage.ts`). Each answer stores the item, category, card style, font, result, time and session.

- **Schema changes**: bump `SCHEMA_VERSION` and add a migration to `MIGRATIONS`, keyed by the version it upgrades from.
- **Unreadable data**: the app copies it to a `kinder-ready:backup:<time>` key and starts fresh.
- **No localStorage, or storage full**: the app keeps working in memory and shows a warning.
- **Settings page**: Export downloads a JSON file. Import reads it back on any device. Reset erases everything after a confirmation.
- **iPad and iPhone**: a home-screen app keeps its own storage, separate from Safari, so pick one and use Export/Import to move progress between them.

### Backstage

**Backstage**, in the top menu, is a page for the parent or teacher. The child never sees it during practice, because the session screen has no menu. It explains the words teachers use for early reading, and it changes no data.

- **Terms**: each term with a short definition and examples, such as phoneme, grapheme, consonant digraph, consonant blend and CVC word.
- **Teaching order**: the six usual steps, from single sounds ("SATPIN") to digraphs, blends, vowel patterns and longer words. It also says what schools expect at kindergarten entry.
- **How to judge difficulty**: the rules teachers use to decide that one sound is more advanced than another.
- **Speech development and scoring**: the approximate ages by which most children say each sound clearly. It tells you to score whether the child knows which sound goes with the letters, not how cleanly the child says it.

"In the app" notes show where the app already practices a concept, such as sight words that start with a digraph. The content is in `web/src/content/backstage.ts`.

<p>
  <img src="docs/screenshots/backstage-landscape.jpg" alt="The Backstage page with its section links and the first terms" width="49%">
  <img src="docs/screenshots/backstage-speech-portrait.jpg" alt="The speech development table and the scoring guidance" width="35%">
</p>

## Workspaces

The root `package.json` declares two Yarn workspaces.

| Workspace | What it does                                                    |
| --------- | --------------------------------------------------------------- |
| `web`     | The Next.js app.                                                |
| `e2e`     | Cypress end-to-end tests. The tests are in `e2e/src/tests`.     |

### Commands

Run these commands from the repository root.

| Command                         | What it does                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `yarn workspace web dev`        | Starts the Next.js development server.                                        |
| `yarn build`                    | Runs `next build`, which writes the static site to `web/out`.                 |
| `yarn start`                    | Serves `web/out` on `http://localhost:3000` with `serve`.                     |
| `yarn lint`                     | Runs ESLint on `web`.                                                         |
| `yarn typecheck`                | Generates Next's route types, then runs `tsc --noEmit` on `web`.              |
| `yarn test`                     | Runs the unit tests (`web/src/**/*.test.ts`) with Vitest.                     |
| `yarn workspace e2e test`       | Opens Cypress against `http://localhost:3000`.                                |
| `yarn workspace e2e ci:test`    | Runs Cypress headless in Chrome. Set `CYPRESS_baseUrl` to test another URL.   |

To run the e2e tests locally, run `yarn build` and `yarn start`, then `yarn workspace e2e ci:test` in another terminal.

## Stack

- [Next.js](https://nextjs.org/) 16 with React 19. `output: 'export'` in `web/next.config.mjs` makes a static site in `web/out`.
- [Tailwind CSS](https://tailwindcss.com/) 4. The `@theme` block in `web/src/app/globals.css` holds the color tokens.
- TypeScript in strict mode, and ESLint 10 with a flat config (`web/eslint.config.mjs`).
- Fonts are self-hosted with `next/font/local` from `web/src/app/fonts`, with their licenses. The app makes no requests to other sites.
- `web/src/app/manifest.ts` and the icons in `web/public` let the app be added to an iPad home screen and open full screen. There is no service worker.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and on pushes to `main`.

1. **check**: install, lint, typecheck (`web` and `e2e`), unit tests, and `next build`. It uploads `web/out` as the `web-out` artifact.
2. **e2e**: downloads `web-out`, serves it with `yarn start`, and runs Cypress against it. If a test fails, it uploads the Cypress screenshots.

## Deploying to Vercel

The repository has no `vercel.json`. Import the repository in the Vercel dashboard with these settings:

| Setting           | Value                                                          |
| ----------------- | -------------------------------------------------------------- |
| Root Directory    | `web`                                                          |
| Framework Preset  | Next.js                                                        |
| Node.js Version   | 26.x (Vercel also reads `engines.node` in `web/package.json`)  |
| Build and install commands | The defaults                                           |

`web` is a Yarn workspace, so Vercel's default install covers every workspace, including `e2e` and its Cypress package. To skip the Cypress binary download during that install, set the environment variable `CYPRESS_INSTALL_BINARY` to `0` (optional; the build works either way).

## Possible follow-ups

- Profiles for more than one child.
- An offline service worker.
- Audio examples in Backstage, once the letter-sound recordings are in the app.

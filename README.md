# kinder-ready

Kinder Ready is a flash-card app for kindergarten entrance exam practice. A parent holds a tablet facing the child, the child answers out loud, and the parent taps **Correct** or **Incorrect**. The app tracks which letters, numbers, counts, shapes and sight words the child knows and which need more practice.

**Learn** teaches letter sounds. The child hears each sound and sees an animated mouth make it. The audio and mouth animation are made before deployment with Azure AI Speech (see [Letter sounds](#letter-sounds)).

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

### Learn: letter sounds

The **Learn** page has three lessons. Pick a lesson and one or more letters, then tap **Start**.

- **Hear the sound**: the letter, a still picture of the mouth making the sound, and a line for the parent to read, such as "Close your lips. Hum: mmm." **Hear the sound** plays the sound and the mouth moves with it. **Hear the name** plays the letter name.
- **Sounds in words**: three words for each letter, with a picture where an emoji shows the word well. The letter with the sound is blue and underlined. Each letter lights up while the voice says it. The cue asks the child for another word with the sound.
- **Say it back**: the sound plays, the child says it, and the parent taps **Correct** or **Incorrect**. After **Incorrect**, the sound plays again and the parent reads the mouth line. These marks are saved like practice answers, under **Letter sounds** on the Progress page. Letter sounds are not part of flash-card practice.

Continuant sounds (m, s, f, v, n, l, z, r) and the short vowels are held long. The stops b, d, g, p, t and k cannot be held, so they are a short pop, and the mouth picture and the parent's line carry the lesson. So are h, j, q (/kw/), w, x (/ks/) and y. No common word starts with /ks/, so the x words end with x (box, fox, six).

**Lesson styles** has the voice, in the same large tiles as the card styles: **Mix voices** picks a voice at random for each letter, and a voice tile pins that voice. Tapping a voice plays a sample. The voices are Ana (Azure's child voice, the default), Jenny, Ava and Guy. The choice is saved with the other settings.

The content is in `web/src/content/phonics.json` (letter sounds, IPA, the mouth lines and the example words). `web/src/content/phonics.ts` explains the fields.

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

## Workspaces

The root `package.json` declares three Yarn workspaces.

| Workspace         | What it does                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `web`             | The Next.js app.                                                      |
| `e2e`             | Cypress end-to-end tests. The tests are in `e2e/src/tests`.           |
| `tools/sound-gen` | Makes the letter-sound audio and mouth animation. See [Letter sounds](#letter-sounds). |

### Commands

Run these commands from the repository root.

| Command                         | What it does                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `yarn workspace web dev`        | Starts the Next.js development server.                                        |
| `yarn build`                    | Packages the letter sounds (`yarn workspace web sounds`), then runs `next build`, which writes the static site to `web/out`. |
| `yarn start`                    | Serves `web/out` on `http://localhost:3000` with `serve`.                     |
| `yarn lint`                     | Runs ESLint on `web`.                                                         |
| `yarn typecheck`                | Generates Next's route types, then runs `tsc --noEmit` on `web`.              |
| `yarn test`                     | Runs the unit tests (`web/src/**/*.test.ts`) with Vitest.                     |
| `yarn workspace e2e test`       | Opens Cypress against `http://localhost:3000`.                                |
| `yarn workspace e2e ci:test`    | Runs Cypress headless in Chrome. Set `CYPRESS_baseUrl` to test another URL.   |
| `yarn workspace sound-gen test` | Runs the sound generator's unit tests (`node --test`).                        |

To run the e2e tests locally, run `yarn build` and `yarn start`, then `yarn workspace e2e ci:test` in another terminal.

## Stack

- [Next.js](https://nextjs.org/) 16 with React 19. `output: 'export'` in `web/next.config.mjs` makes a static site in `web/out`.
- [Tailwind CSS](https://tailwindcss.com/) 4. The `@theme` block in `web/src/app/globals.css` holds the color tokens.
- TypeScript in strict mode, and ESLint 10 with a flat config (`web/eslint.config.mjs`).
- Fonts are self-hosted with `next/font/local` from `web/src/app/fonts`, with their licenses. The app makes no requests to other sites. The letter sounds are static files made at build time (see [Letter sounds](#letter-sounds)).
- `web/src/app/manifest.ts` and the icons in `web/public` let the app be added to an iPad home screen and open full screen. There is no service worker.

## Letter sounds

The Learn lessons use audio, viseme timings and an animated SVG mouth from [Azure AI Speech](https://learn.microsoft.com/azure/ai-services/speech-service/how-to-speech-synthesis-viseme) neural text to speech. `tools/sound-gen` makes them at build time. The app then needs no server and no key: the files are static, under `/sounds`.

The generated files are not in git. Azure's mouth SVG says "MS corporation, all rights reserved", so it stays out of the public repository.

### Make the sounds on your computer

1. Get an Azure Speech resource key and region (the free F0 tier is enough: a full pass of all four voices is about 1,500 billed characters).
2. Put them in `~/.config/kinder-ready/azure-speech.env`:
   ```
   AZURE_SPEECH_KEY=<your key>
   AZURE_SPEECH_REGION=eastus
   ```
   Or set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` in the environment. The environment wins over the file.
3. Run `yarn build`, or only `yarn workspace web sounds`. The sounds go to `web/public/sounds`, so `yarn workspace web dev` plays them too.

The tool never prints, logs or writes the key.

### Deploy with sounds on Vercel

In the Vercel project, under **Settings → Environment Variables**, set:

| Name                  | Value                                   |
| --------------------- | --------------------------------------- |
| `AZURE_SPEECH_KEY`    | The Azure Speech resource key           |
| `AZURE_SPEECH_REGION` | Its region, such as `eastus`            |

The default build command (`yarn build`) then makes the sounds on every deployment. Keep **Include files outside the root directory in the Build Step** on (the default), because the generator is in `tools/sound-gen`.

### What the generator does

`node tools/sound-gen/src/cli.ts <command>`, or `yarn workspace sound-gen <command>`:

| Command    | What it does |
| ---------- | ------------ |
| `generate` | Asks Azure for every sound, letter name and word in `phonics.json`, in every voice (`--voices ana,jenny` for fewer, `--only words/mom` for one). It skips entries already in the cache. The only command that uses the network or the key. |
| `validate` | Checks the cache: audio present, viseme times in order and inside the audio, an SVG mouth, and each word's letters matched to its visemes. |
| `package`  | Writes the bundle to `web/public/sounds` (`--output` for another folder): `phonemes/`, `letters/` and `words/`, one folder per concept and voice with `audio.mp3`, `mouth.svg` and `metadata.json`, plus `manifest.json`. |
| `build`    | What `yarn build` runs. With a key, `generate`, then `package` (every voice must be complete). Without a key, it packages the voices already in the cache, or nothing. The build still succeeds, and the Learn page says the sounds are not generated. |

- **Cache**: one folder per request in `web/.next/cache/sound-gen`, named by a hash of the voice and SSML. Only a changed entry goes to Azure again, so a rebuild costs nothing. Vercel keeps `.next/cache` between builds.
- **Sync**: the audio element is the only clock. The mouth (`svg.pauseAnimations()`, then `svg.setCurrentTime()` on every frame) and the letter highlights are set from `audio.currentTime`. Some voices have more silence before the speech than their visemes show (Ava's speech starts about 85 ms after her first viseme). `package` measures where the speech starts in each file and stores a correction in its `metadata.json`, so the mouth matches the audio in every voice.
- **Tests** do not use Azure output. `yarn workspace sound-gen fixture` rebuilds `e2e/src/fixtures/sounds`, a tiny synthetic bundle (tones and a simple mouth) that the unit tests read and the e2e tests serve at `/sounds`.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and on pushes to `main`.

1. **check**: install, lint, typecheck (`web`, `e2e` and `sound-gen`), unit tests (`web` and `sound-gen`), and `yarn workspace web build`. CI has no Azure key, so the build has no sounds. It uploads `web/out` as the `web-out` artifact.
2. **e2e**: downloads `web-out`, serves it with `yarn start`, and runs Cypress against it. If a test fails, it uploads the Cypress screenshots.

## Deploying to Vercel

The repository has no `vercel.json`. Import the repository in the Vercel dashboard with these settings:

| Setting           | Value                                                          |
| ----------------- | -------------------------------------------------------------- |
| Root Directory    | `web`                                                          |
| Framework Preset  | Next.js                                                        |
| Node.js Version   | 26.x (Vercel also reads `engines.node` in `web/package.json`)  |
| Build and install commands | The defaults                                           |
| Environment variables | `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, for the letter sounds ([Letter sounds](#letter-sounds)). Without them the site builds, with no sounds. |

`web` is a Yarn workspace, so Vercel's default install covers every workspace, including `e2e` and its Cypress package. To skip the Cypress binary download during that install, set the environment variable `CYPRESS_INSTALL_BINARY` to `0` (optional; the build works either way).

## Possible follow-ups

- Profiles for more than one child.
- An offline service worker.

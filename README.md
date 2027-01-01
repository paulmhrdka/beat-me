# Paradido

A metronome for sticking practice on a drum pad. It shows and sounds which hand plays each note.

**App:** https://beat-me-audio-test.vercel.app

It is a web app that installs to the Home Screen and works offline after the first load. There is no account, server or analytics: all practice data stays in the browser.

## Features

- **Metronome:** 30 to 260 BPM, tap tempo, 8 time signatures, subdivisions up to 1/32, and accented or muted beats
- **Patterns:** 8 built-in stickings, plus your own patterns of 2 to 16 notes with accents and ghost notes
- **Speed trainer:** raises the tempo every few bars, up to a target
- **Gap click:** silences some bars to test your internal pulse
- **Sessions:** plays several blocks in order, hands-free
- **Progress:** records your best clean BPM per pattern and subdivision, with a weekly chart
- **Backup:** exports everything to one JSON file and restores it

Clearing the browser's data or removing the installed app can erase your practice data, so export a backup from Settings now and then.

### Desktop shortcuts

| Key | Action |
| --- | --- |
| Space | Start or stop |
| ↑ / ↓ | Change the tempo by 1 BPM, or by 5 with Shift |
| T | Tap tempo |

## Development

Built with Svelte 5, TypeScript and Vite. Use Node.js 24, the version CI runs.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server, without offline support |
| `npm run build` | Builds the app into `dist/` |
| `npm run preview` | Serves the build, including offline support |
| `npm run check` | Checks types |
| `npm test` | Runs the unit tests |
| `npm run test:browser` | Runs the browser tests in Chromium and WebKit |

Before the first browser test run, install the browsers with `npx playwright install chromium webkit`. The tests use ports 5198 and 5199. To run one set only, add a project: `npm run test:browser -- --project=chromium`.

### Structure

```
src/
  engine/    Timing, scheduling and sounds
  domain/    Patterns, sessions, progress and backup rules
  storage/   IndexedDB
  screens/   One component per screen
  ui/        Shared controls
  styles/    Colours, type and spacing
tests/
  browser/   Playwright tests
```

`src/metronome.svelte.ts` connects the engine, the stored data and the screens.

Notes are booked ahead on the Web Audio clock, never played from a JavaScript timer, so a slow screen cannot move a click. The browser tests check that rendered notes stay within 2 ms of their expected time over 10 minutes.

### Branches and deployment

| Branch | Vercel deployment |
| --- | --- |
| `develop` | Preview |
| `master` | Production |

Work goes to `develop` first, then to `master`. GitHub Actions runs every check on each push to either branch. Vercel deploys on its own and does not wait for those checks, so merge to `master` only when `develop` is green.

## Documents

- [Product requirements](Paradido-PRD.md)
- [Development plan](PLAN.md)

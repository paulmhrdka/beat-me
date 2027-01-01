# Paradido development plan

26 Dec 2026 · Based on `Paradido-PRD.md` and `design/beatme-design.pen`

## Decisions

| Topic | Decision |
| --- | --- |
| Stack | Svelte 5, TypeScript, Vite. No SvelteKit, no server. |
| Storage | IndexedDB through `idb` |
| Offline and install | `vite-plugin-pwa` |
| Tests | Vitest for logic, Playwright for screens |
| Styling | Plain CSS using the Pencil colours. Archivo bundled with the app. |
| Hosting | Vercel, Analytics off. Permanent address: `beat-me-audio-test.vercel.app` |
| App icon | Two pads, teal left and orange right (`design/app-icon.svg`) |
| Listening | Phone speaker or wired. Bluetooth is best effort. |
| Music from other apps | Not supported. Clicking in silent mode has priority. |
| Clean BPM | Prefilled with the last BPM, adjustable with −/+ before tapping Clean |
| Desktop | Full desktop layout, not a stretched phone layout |

## Rules added to the PRD

These fill gaps in the PRD. Change any of them before the step that builds it.

1. In x/8 time every eighth note clicks and has its own accent setting. BPM still counts quarter notes.
2. Each session block has its own time signature, 4/4 by default.
3. In x/8, a pattern that suggests triplets or sextuplets starts at 1/16, because M4 does not offer them there.
4. After a call or app switch, playback stops. The player taps Start again.
5. The install reminder never blocks saving.
6. A session block keeps a copy of its pattern, so deleting a custom pattern does not break the session.
7. A session asks "Was it clean?" once per pattern and subdivision, because records use both. Blocks played for less than 1 minute are not asked about.
8. Plain metronome practice, with no pattern, is not logged.
9. Weeks in the progress chart start on Monday.
10. A block's length does not include its count-in. Sessions always count in at least 1 bar.
11. A paused session resumes at the start of the bar it was paused in, after a count-in.
12. Added after the PRD: 1/32 notes, in every time signature. This extends M4.
13. After a speed trainer, the result screen starts from the last step played in full, not from a tempo that was only just reached. Before the first step ends, it starts from the start tempo.

## Structure

```
src/
  engine/    timing, scheduler, sounds. No Svelte imports.
  domain/    patterns, sessions, records. Pure functions.
  storage/   IndexedDB, backup, restore
  screens/   one Svelte component per screen
  ui/        shared controls: pads, note strip, stepper, sheet
  styles/    colours, type and spacing from Pencil
```

### Audio engine

- Time is counted in whole ticks, 24 per quarter note. Every subdivision and every eighth note lands on a whole tick, so rounding cannot build up into drift.
- A pure function turns the settings into events: tick, click or hand, sound level. It is tested without any audio.
- The scheduler books events about 200 ms ahead on the Web Audio clock. A timer only tops up the queue.
- A tempo change cancels booked notes after the next one and books them again at the new tempo.
- The screen reads the audio clock on each frame and lights the matching hand. A slow frame can skip a light but cannot move a click.
- Stop cancels booked notes, the timer and the wake lock.

### Data

| Store | Notes |
| --- | --- |
| `patterns` | Custom patterns only. The 8 built-ins live in code. |
| `sessions` | Ordered blocks, each with a copy of its pattern |
| `logs` | Includes the pattern name and sticking, so entries survive deletion (D4) |
| `settings` | Last setup, sounds, volumes, count-in, gap cue, last backup date |

Records and charts are calculated from `logs` and never stored, so editing a log entry always updates them (R5). A restore checks the whole file first, then replaces everything in one transaction (D2, D3).

## Steps

Each step ends with something to try on the phone. The next step starts when its checks pass.

### 1. Audio test on the iPhone

Project setup, first Vercel deploy, and a bare page with Start/Stop, 80/120/260 BPM and L/R lights.

- [x] Automated: rendered audio lands within 2 ms at 80, 120 and 260 BPM, with no drift over 10 minutes (Q1, Q2)
- [x] iPhone: clicks in silent mode, from Safari and from the Home Screen
- [x] iPhone: screen stays awake while playing (Q4)
- [x] iPhone: locking, switching apps and a call never cause a burst of clicks (Q6)
- [x] iPhone: the lights look in time with the sound (Q3)

**Decision point:** if silent mode or timing fails, we change the audio approach before building anything else.

### 2. Core metronome

M1–M8 and S1–S6. Metronome screen in all its states, installable and offline.

- [x] Every time signature and subdivision gives the expected events
- [x] Tempo changes apply from the next note
- [x] Works in airplane mode after the first load
- [ ] Settings return after reopening

### 3. Patterns

P1–P4. Pattern list, editor, delete confirmation and the two-row strip for long patterns.

- [x] All 8 built-ins match the PRD's sticking and accents
- [x] The five stroke roll crosses the bar line without restarting
- [x] Custom patterns of 2 and 16 notes save, play and reload

### 4. Practice tools

T1–T4, G1–G4 and E1–E4. Speed trainer, gap click, session editor, block editor and player.

- [x] The default trainer reaches 120 BPM after 64 bars, about 2:40
- [x] Every fourth bar is silent with the default gap click, and the next bar is on time
- [x] Trainer and gap click work together
- [x] A three-block session finishes without touching the phone

### 5. Progress and backup

R1–R5 and D1–D6. Result screens with −/+ BPM, records, chart, log editing, backup, restore and install reminder.

- [x] A higher clean tempo updates the record and chart
- [x] Editing or deleting a log entry updates both
- [x] Export, erase, restore returns identical data
- [x] Invalid files change nothing
- [x] The delete pattern sheet says past log entries stay in Progress, as designed

### 6. Desktop

Design the remaining desktop screens in Pencil for approval, then build them.

- [x] Every feature works at 1440 × 900 with mouse and keyboard
- [x] The phone layout is unchanged

### 7. Final checks

- [ ] Every acceptance check in the PRD passes on the iPhone 15
- [x] VoiceOver labels, 4.5:1 contrast and Reduce Motion (Q9)
- [x] An update installs without losing data, and never during playback (Q7)

## Needed from Paul

- iOS version, before step 1

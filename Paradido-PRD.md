# PRD: Sticking metronome (PWA)

26 Dec 2026 · @Paul

## Summary

A free, personal metronome that shows and sounds which hand plays each note, built for sticking practice on a pad. It installs from Safari as a web app (PWA), works offline and has no account, ads or subscription.

**User:** only me as drummer, practising basic stickings on a practice pad at varied tempos, commonly 80 and 120 BPM.

**Goals**

- Keep steady time while showing the correct hand, accent and ghost note
- Build speed gradually and test the player’s internal pulse
- Show progress as the highest BPM played cleanly for each pattern

**Fixed constraints**

- PWA only
- No sign-in, server or analytics; all practice data stays on the client (mobile/desktop web)
- All interface text is in English
- Modern, minimalist look. The visual design will be supplied separately; the [existing mockup](https://claude.ai/artifact/FtjYPpQNayyBipcp6qwfog) is a reference for content and flow only.

## Scope

Version 1 covers the full practice loop: choose a pattern, play, raise the tempo, record the result.

| In version 1 | Not in version 1 |
| --- | --- |
| Core metronome | Guaranteed sound with the screen locked or in another app |
| Sticking display and pattern library | Guaranteed playback alongside music from another app |
| Custom pattern editor | Flams, drags and other grace notes |
| Separate sounds for right and left hand | Hit detection through the microphone |
| Speed trainer and gap click | Accounts, cloud sync and sharing |
| Timed practice sessions | Native iOS, Android and Apple Watch apps |
| Local progress log and backup | Notes of unequal length within a pattern |

## Functional requirements

Every requirement below is required for version 1.

### Timing rules

These rules apply to every feature.

- BPM always counts quarter notes, including in 6/8 and 7/8.
- A pattern plays one note per subdivision, evenly spaced.
- A pattern repeats continuously and may cross a bar line. It restarts from its first note only when playback starts.
- Bars follow the time signature. Speed trainer and gap click count bars, not pattern repeats.

### Metronome

| ID | Requirement |
| --- | --- |
| M1 | Set tempo from 30 to 260 BPM by slider, −5/−1/+1/+5 buttons or typing a number. |
| M2 | Tap tempo averages the last 5 taps and resets after a 3-second pause. |
| M3 | Choose 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8 or 12/8. |
| M4 | Choose 1/4, 1/8, 1/16, triplet or sextuplet. In x/8 signatures only 1/8 and 1/16 are offered. |
| M5 | Set each beat to accented, normal or muted. Beat 1 is accented by default. |
| M6 | Choose a count-in of 0, 1 or 2 bars. Default: 1. |
| M7 | Start and stop with one large control. Tempo changes during playback apply from the next note, without a stop. |
| M8 | Restore the last used pattern and settings when the app opens. |

### Sticking display and sound

| ID | Requirement |
| --- | --- |
| S1 | Show the notes of the current beat as large L and R letters in one row, with a line that moves through the beat. While playing, the current note is lit in its hand's color until the next one. The light then fades out smoothly. Nothing blinks between notes, pulses or changes size. With the device's Reduce Motion setting, fast notes light in groups, so the light moves about 4 times a second at most. A beat with one or two notes is shown together with the next ones. |
| S2 | Show the notes that come next. Mark accents and ghost notes. The Patterns screens show the full pattern. |
| S3 | Give the right and left hand different sounds. Accents are louder and ghost notes quieter. |
| S4 | Offer at least 3 beat-click sounds. |
| S5 | Control beat-click and hand-sound volume separately. Either can be turned off. |
| S6 | Allow playback with no pattern, as a plain metronome. |

### Patterns

| ID | Requirement |
| --- | --- |
| P1 | Include the 8 built-in patterns listed below. They cannot be edited or deleted, but can be duplicated. |
| P2 | Create a custom pattern of 2 to 16 notes. Each note is R or L, and normal, accented or ghost. |
| P3 | Name, preview, edit, duplicate and delete custom patterns. Deleting asks for confirmation. |
| P4 | Suggest a subdivision when a pattern is chosen. The player can change it. |

### Speed trainer

| ID | Requirement |
| --- | --- |
| T1 | Set start BPM, target BPM, BPM step and bars per step. Defaults: 80, 120, 5 and 8. |
| T2 | Change tempo exactly on a bar line. Never go past the target. |
| T3 | Hold the target tempo until the player stops or the session block ends. |
| T4 | Show the current BPM and bars left before the next step. |

### Gap click

| ID | Requirement |
| --- | --- |
| G1 | Set the number of sounding bars and silent bars, 1 to 8 each. Default: 3 sounding, 1 silent. |
| G2 | Silence all sounds in a silent bar while time continues. |
| G3 | Hide the moving L/R cue in silent bars by default. A setting keeps it visible. |
| G4 | Work together with the speed trainer. Silent bars count towards its bars per step. |

### Practice sessions

| ID | Requirement |
| --- | --- |
| E1 | Build a session from ordered blocks. Each block has a pattern, subdivision, tempo or speed trainer, optional gap click and length in minutes. |
| E2 | Save, edit, reorder, duplicate and delete sessions and blocks. |
| E3 | Show time left and the next block. Allow pause, skip and end. |
| E4 | Finish the current bar when a block’s time runs out, then count in the next block. |

### Progress

| ID | Requirement |
| --- | --- |
| R1 | After a session, or after 1 minute or more with a pattern, show the last BPM played and ask “Was it clean?”. |
| R2 | Offer “Clean”, “Not yet” and “Skip”. A session asks once for each pattern it played. |
| R3 | Record the highest clean BPM for each pattern and subdivision. The same BPM is far harder in 1/16 than in 1/8. |
| R4 | Chart the best clean BPM per week for a chosen pattern and subdivision. |
| R5 | Edit or delete a log entry. Records and charts update to match. |

## Built-in patterns

Version 1 ships with 8 patterns, all played with evenly spaced notes.

| Pattern | Sticking | Notes | Suggested subdivision |
| --- | --- | --- | --- |
| Single stroke | RLRL | 4 | 1/16 |
| Double stroke | RRLL | 4 | 1/16 |
| Triple stroke | RRRLLL | 6 | Triplet |
| Single paradiddle | RLRR LRLL | 8 | 1/16 |
| Inverted paradiddle | RLLR LRRL | 8 | 1/16 |
| Double paradiddle | RLRLRR LRLRLL | 12 | Sextuplet |
| Paradiddle-diddle | RLRRLL | 6 | Sextuplet |
| Five stroke roll | RRLLR LLRRL | 10 | 1/16 |

Each group shown above starts with an accent, except the five stroke roll, where the last note of each group is accented. At 1/16, the five stroke roll crosses the bar line because its notes are evenly spaced.

## Screens and flow

Four main screens are always one tap apart. Layout, colour and type are left to the final design.

| Screen | Must contain |
| --- | --- |
| Metronome | Current and next notes, pattern name, BPM and tempo controls, time signature, subdivision, sound, tap tempo, start/stop |
| Patterns | Built-in and custom patterns with their sticking, plus create and select actions |
| Pattern editor | Name, note grid, R/L, normal/accent/ghost, note count, preview, save |
| Practice | Speed trainer, gap click, saved sessions, start session |
| Session player | Current and next notes, BPM, current and next block, time left, pause, skip, end |
| Session result | Pattern, last BPM, Clean / Not yet / Skip |
| Progress | Best clean BPM, weekly chart, log entries |
| Settings | Sounds and volumes, count-in, gap-click cue, backup and restore |

**Main flow**

1. Choose a pattern, or start a saved session.
2. Set the tempo, or use the speed trainer.
3. Play after the count-in.
4. Stop, or let the session finish.
5. Mark the result as Clean or Not yet.
6. See the updated record in Progress.

**Design needs**

- Current notes and BPM readable from the practice pad, with the phone about 1 metre away
- Start/stop and tempo buttons easy to hit between exercises: at least 48 × 48 px
- Hand clear from the letter, not colour alone
- Portrait layout that respects the iPhone 15 safe areas
- Short, plain English labels, such as “Start”, “Stop”, “Tap”, “Patterns”, “Practice” and “Progress”
- Useful empty states, such as “No clean tempos yet. Finish a practice to add one.”

## Data and backup

All data is stored in the browser database on the phone. Removing the app from the Home Screen can erase it, so backup is part of version 1.

| Data | Fields |
| --- | --- |
| Pattern | Name, notes (hand and type), suggested subdivision |
| Session | Name, ordered blocks |
| Log entry | Date, pattern, subdivision, BPM, clean or not yet, duration |
| Settings | Last metronome setup, sounds, volumes, count-in, gap-click cue |

- **D1:** Export everything to one JSON file through the iPhone share sheet.
- **D2:** Restore from that file after a warning that current data will be replaced.
- **D3:** Reject an invalid file without changing current data.
- **D4:** Keep past log entries when their custom pattern is deleted.
- **D5:** Ask the browser to keep the data persistently, and show the date of the last backup.
- **D6:** Ask the player to install the app before saving data, because Safari and the installed app may not share storage.

## Technical and quality requirements

Steady audio is the top priority. If drawing falls behind, the display may skip a frame but the click must not move.

| ID | Area | Requirement |
| --- | --- | --- |
| Q1 | Audio timing | Schedule notes ahead on the Web Audio clock, never directly from a JavaScript timer. Notes in a recorded output land within 2 ms of their expected time. |
| Q2 | Drift | No accumulated drift in a 10-minute run. |
| Q3 | Visual sync | The L/R cue appears within 50 ms of its sound on the iPhone speaker. |
| Q4 | Screen | Keep the screen awake during playback, and release it on stop. |
| Q5 | Offline | Every feature works in airplane mode after the first load. |
| Q6 | Interruptions | After a call, alarm or app switch, stop cleanly or resume in time. Never play a burst of late clicks. |
| Q7 | Updates | Install new versions without losing data, and never during playback. |
| Q8 | Hosting | Static files on a free HTTPS host. No practice data leaves the phone. |
| Q9 | Accessibility | Support VoiceOver labels, text contrast of at least 4.5:1 and the Reduce Motion setting. |

## Delivery

Development starts with an audio test on the real iPhone, because iOS audio behaviour is the largest unknown.

1. **Audio test:** a bare page that plays at 80 and 120 BPM. Check timing, silent mode, screen lock, app switching and music from another app.
2. **Core metronome:** M1–M8 and S1–S6, installable and offline.
3. **Patterns:** P1–P4.
4. **Practice tools:** speed trainer, gap click and sessions.
5. **Progress and backup:** R1–R5 and D1–D6.
6. **Final design and device check:** apply the supplied design and run the acceptance checks.

### Risks

| Risk | Response |
| --- | --- |
| iOS stops web audio when the screen locks | Keep the screen awake. Treat locked-screen sound as a bonus if the audio test passes. |
| Starting the metronome pauses music from another app | Record the result in the audio test. Do not promise mixing in version 1. |
| Silent mode mutes the click | Test audio-session settings. If still muted, show a clear hint. |
| Bluetooth headphones delay sound behind the display | Correct for reported delay where available. Recommend the speaker or wired headphones. |
| Phone data is erased | Request persistent storage and provide backup and restore. |

### Acceptance checks

Version 1 is done when all of these pass on the iPhone 15.

- [ ] The app installs from Safari and opens full screen.
- [ ] All features work in airplane mode.
- [ ] Timing meets Q1 and Q2 at 80, 120 and 260 BPM.
- [ ] Every built-in pattern shows and sounds the correct hand for each note.
- [ ] In 4/4, the default speed trainer reaches 120 BPM after 64 bars, about 2 minutes 40 seconds after the count-in.
- [ ] With the default gap click, every fourth bar is silent and the next bar starts on time.
- [ ] A three-block session runs to the end without touching the phone.
- [ ] Marking a higher tempo as Clean updates the record and chart.
- [ ] A backup restores all patterns, sessions, logs and settings.
- [ ] No screen contains Indonesian text or asks for an account.

## Open decisions

- [ ] What is the app called, and what icon should it use?
- [ ] When will the final design be ready, and in what format?
- [ ] Is a public but unlisted web address acceptable? Anyone with the link could open the app, but not see the practice data.
- [ ] If the audio test shows that locked-screen sound is unreliable, is practising with the screen on still acceptable?

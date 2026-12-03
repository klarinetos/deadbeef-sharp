<div align="center">

# DEADBEEF♯

**A music theory trainer for intervals, notes, and tones.**

[Features](#features) · [Getting started](#getting-started) · [Roadmap](#roadmap) · [Contributing](#contributing) · [License](#license)

</div>

---

> **Status: early development (v0.1).** The core trainer works. Expect rough edges while it grows.

## About

DEADBEEF♯ drills the fundamentals of music theory through quick questions. You're given notes, intervals,
tone counts, and keys, and you answer by tapping buttons. There's no sheet music to read and no audio to listen to:
the focus is on knowing the theory cold.

It's meant for students preparing for theory exams, self-taught players filling in gaps, and anyone who wants
to spell intervals instantly instead of counting on their fingers.

## Features

### Question types

| Type | You're given | You answer | Example |
|---|---|---|---|
| **Find the note** | A root note and an interval | The note that interval above the root | Major 3rd above E → **G♯** |
| **Name the interval** | Two notes, lower one first | The interval between them | E → B♭ → **d5** |
| **Notes to tones** | Two notes, lower one first | How many tones apart they are | C → G → **3½ tones** |
| **Interval to tones** | An interval | How many tones it spans | Minor 3rd → **1½ tones** |
| **Tones to interval** | A number of tones | The interval that spans it | 3½ tones → **P5** |
| **Interval addition** | Two intervals added together | The resulting interval | M3 + m3 → **P5** |
| **Interval subtraction** | One interval taken from another | The resulting interval | P5 − M3 → **m3** |
| **Degree to chord** | A key and a scale degree | The chord's root, quality, and optionally its 7th | Dominant of D major → **A, major, minor 7th (A7)** |

Spelling matters. A major 3rd above E is G♯, not A♭, and C → F♯ (A4) is a different interval from
C → G♭ (d5), even though both are 3 tones. Unisons and octaves are never asked; they're too easy.

### Answering

The **Input** settings choose how tone and interval answers are entered:

- **Buttons:** tap the answer from a list.
- **Counter** (the default), which builds the answer step by step so the buttons never hint at it:
  - **Tones:** count whole tones up or down, tap **+½** to add a half tone, then **Check**.
  - **Intervals:** count the interval number up or down, then **Check**. One toggle alters it: **min** on
    2nds, 3rds, 6ths, and 7ths, **aug** on 4ths, and **dim** on 5ths. Left off, the interval is major or
    perfect.
  - When an answer can be bigger than an octave, a button in the corner jumps an octave: **+6** / **−6**
    tones, or **+7** / **−7** interval numbers (a 3rd plus an octave is a 10th). It shows + below an octave
    and − from an octave up.

The interval counter has a **Challenging** mode, set with its ⚙ button. Some questions then ask for the
answer respelled as an augmented or diminished interval, starting with one of the two chosen: a P4 becomes
**A3**, an M2 becomes **d3**. If the chosen quality can't work, tap the switch button to change it. Switching
when you didn't need to scores no point, even if the answer is right. You set how often challenges come up.
They appear in Tones to interval and Interval addition and subtraction, never in Name the interval, whose notes
fix the spelling.

**Notes** and **chord qualities** are always answered by tapping a button.

### Options for each question type

Each question type has a gear button with its own options:

- **Find the note** and **Name the interval:** tick which intervals to practice, from m2 to M7.
- **Notes to tones**, **Interval to tones**, and **Tones to interval:**
  - **Range:** within an octave, up to a 13th, or within two octaves. Past the octave, notes show
    octave numbers (C4 → E5) so the distance is unambiguous.
  - **Interval numbers:** all, odd only (3rds, 5ths, 7ths, 9ths…), or even only.
- **Interval addition** and **Interval subtraction:** a **Go past the octave** switch. Off keeps everything within an octave; on allows up to two octaves.
  Both intervals in the question and the answer stay within it.
- **Degree to chord:**
  - **Keys:** major, minor, or both.
  - **Minor scale:** harmonic minor (major dominant, leading tone) or natural minor (minor dominant, subtonic).
  - **Chords:** triads (root and quality) or seventh chords (also the quality of the 7th).
  - **Degrees:** tick which degrees to practice, from tonic to leading tone.

### Session options

- **Question types:** practice any combination of the eight.
- **Order:** round robin or random. Random has a ⚙ button with a **Custom odds** switch: off makes every type equally likely, on lets you set the odds per type.
- **Length:** 5, 10, 20, or 50 questions, or keep going until you stop.
- **Note names:** letters (C D E), solfège (Do Re Mi), or a random mix.
- **Accidentals:** sharps only, flats only, both in the same question, or each question randomly all sharps
  or all flats.

Your settings are remembered between visits. At the end of a session you get your score, accuracy per
question type, and a list of the questions you missed with the correct answers.

## Getting started

You need [Node.js](https://nodejs.org/) 20 or later.

```bash
git clone https://github.com/klarinetos/deadbeef-sharp.git
cd deadbeef-sharp
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server with hot reload |
| `npm test` | Runs the test suite once |
| `npm run test:watch` | Runs tests on every change |
| `npm run typecheck` | Checks types without building |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the production build locally |

### Android

The Android app is built with [Capacitor](https://capacitorjs.com/), which wraps the web app in a native
shell. Download the APK from the latest [release](../../releases/latest) and open it on your phone; Android
will ask you to allow installing apps from your browser or file manager.

To publish a release, bump `version` in `package.json`, move the changelog's Unreleased notes under the new
version, then push a matching tag such as `v0.2.0`. GitHub Actions builds the APK and creates the release.

Release APKs are signed with a permanent key, so each one installs over the previous version. The key and its
passwords are stored as repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and never committed. Without them, the workflow builds a debug APK
instead.

To build locally instead, install [Android Studio](https://developer.android.com/studio) and JDK 21, then:

```bash
npm run build
npx cap sync android
npx cap open android
```

Built with [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/),
[Vite](https://vite.dev/), and [Vitest](https://vitest.dev/).

## Project structure

```
deadbeef-sharp/
├── .github/            Issue and pull request templates
├── docs/               Design notes and documentation
├── public/             Static files served as-is (favicon)
├── src/
│   ├── theory/         Note spelling, intervals, and tone counts (no UI)
│   ├── quiz/           Question generation, question-type picker, settings
│   ├── components/     Settings, quiz, and results screens
│   ├── App.tsx         Screen flow
│   └── styles.css      Styles (dark and teal theme)
└── tests/              Unit tests for the theory and quiz logic
```

## Roadmap

| Milestone | Scope | Status |
|---|---|---|
| **v0.1** | Four interval and tone question types, session options, results | Done |
| **v0.2** | Options per question type, compound intervals for tone questions | Done |
| **v0.3** | Descending intervals, E♯/B♯/F♭/C♭ and double accidentals | Planned |
| **v0.4** | Scale spelling and scale degrees | Planned |
| **v0.5** | Progress tracking across sessions | Planned |
| **v1.0** | Key signatures, chord spelling, first stable release | Planned |
| **Later** | Ear training for intervals and scales | Exploring |

See the [issue tracker](../../issues) for detailed tasks.

## Contributing

Bug reports, ideas, and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

Copyright © 2026 Klarinetos Plokamias. All rights reserved.

The code is public so you can read it, run the app for personal use, and contribute through pull requests.
It may not be republished, redistributed, or sold, including on app stores. See [LICENSE](LICENSE) for the
full terms.

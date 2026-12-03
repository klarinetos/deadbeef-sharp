# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-11-30

### Added

- Game modes, with a clock on every question:
  - **Classic:** a set number of questions, timed. The clock stops on your last answer, and the results
    show your time and the average per question.
  - **Sprint:** answer as many as you can before time runs out. Set the time with −1 min / −30 s /
    +30 s / +1 min buttons, up to 10 minutes (1 minute by default). A bar shows the time left, the clock
    turns red for the last 10 seconds, and the round ends when time runs out.
  - Sprint lives: pick 1 to 5 pixel-art hearts (3 by default). Each wrong answer costs one, and losing
    the last ends the sprint early.
- Interval addition and interval subtraction question types, such as M3 + m3 = P5 and P5 − M3 = m3. A
  "Go past the octave" switch allows intervals and answers up to two octaves. Subtraction questions remind
  you that an interval minus itself equals a unison.
- Input settings, before Note names: answer intervals and tones with buttons or with counters.
  - Tone counter: whole tones up or down, plus a +½ toggle.
  - Interval counter: the interval number up or down, plus its quality beside it: maj / min buttons on
    2nds, 3rds, 6ths, and 7ths (maj chosen to start), and a dim toggle on 5ths (perfect when off). The
    tritone is entered as a diminished 5th, which also answers an augmented 4th. Above it, it shows the full name of the interval being built, such as
    "Perfect 5th" (or just "Unison", "Octave", "Double octave").
  - When an answer can be bigger than an octave, a corner button jumps an octave: +6 / +7 in the top
    corner, and −6 / −7 in the bottom corner once you're past the octave.
  - The counter sits centred in the answer box, with its toggles to the side.
  - On phones the Check button is bigger and sits above the answer, aligned right.
  - A Left-handed switch mirrors the answer area: Check and the counter toggles go on the left, and the
    octave button on the right.
- Challenging mode for the interval counter: some questions ask for the answer respelled as an augmented or
  diminished interval, such as A3 for a P4. A switch button changes the preset quality, crossing it out;
  switching when it wasn't needed scores no point. You choose how often challenges appear.

### Changed

- New look: dark and teal, always dark. Correct answers show in lime, wrong ones in red.
- Every answer, buttons included, is submitted with Check, so a mis-tap can be changed. After checking,
  Check turns into Next, coloured green, red, or yellow (right but no point), with no feedback box: the
  right button lights up green, a wrong interval on the counter is struck through with the right one
  written above it, and notes (such as the right number of tones) appear as plain text under the answer.
- New logo: a bull skull with a ♯ eye, next to the title on the main menu and as the app icon (on every
  Android version, with a line-drawing version for themed icons), the browser tab icon, and the launch
  screen.
- Bigger logo, and a bigger solid-teal ▶ Start button pinned to the bottom of the screen. On the results
  screen, Back to menu and Play again are pinned to the bottom the same way.
- On phones, a question too tall for the screen switches to a compact layout (smaller logo, tighter
  spacing) so it fits without scrolling, such as a chord question with 7ths.
- On/off settings use toggle switches, such as "Include 7ths" for Degree to chord.
- Order is Round robin or Random. Custom odds sit behind a ⚙ button next to Random, and turn themselves
  off if you close the options with every type at the same odds.
- Number of questions is set with −10 / −5 / +5 / +10 buttons around the count, from 0 to 50 (0 blocks Start), and an
  Unlimited switch replaces the ∞ option.
- Tones to interval accepts any interval of the right size, so 3 tones can be answered as A4 or d5.
- Input, Note names, and Accidentals moved to a separate Settings page. Swipe left from the main menu
  to reach it, or tap Settings at the bottom of the menu; swipe right or tap Back to return.
- An AMOLED black setting (under Display in Settings) makes the background pitch black.

## [0.1.0] - 2026-11-14

First release.

### Added

- Six question types:
  - **Find the note:** given a root note and an interval, find the other note.
  - **Name the interval:** given two notes, name the interval between them.
  - **Notes to tones:** given two notes, count how many tones apart they are.
  - **Interval to tones:** given an interval, say how many tones it spans.
  - **Tones to interval:** given a number of tones, name the interval. When two intervals share a size
    (A4 and d5), only one of them, picked at random, is offered as an answer.
  - **Degree to chord:** given a key and a scale degree, name the chord's root, quality, and optionally the
    quality of its 7th, all on one screen.
- Options for each question type, behind a gear button on its card:
  - Find the note and Name the interval: choose which intervals to practice.
  - Tone questions: choose the range (within an octave, up to a 13th, or within two octaves) and which
    interval numbers to use (all, odd only, or even only). Past the octave, notes show octave numbers.
  - Degree to chord: major or minor keys, harmonic or natural minor, triads or seventh chords, and which
    degrees to practice.
- Session options: question types, order (round robin, random, or custom odds), length (including
  unlimited), note names (letters, solfège, or both), and accidentals (sharps, flats, both, or random).
- Results screen with score, accuracy per question type, and missed questions.
- Settings are saved between visits.
- Light and dark themes, and a layout that works on phones.
- Android app, built with Capacitor, with its own icon and launch screen. Pushing a version tag publishes a
  GitHub Release with the APK attached.
- Unit tests for the theory and quiz logic.

[Unreleased]: https://github.com/klarinetos/deadbeef-sharp/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/klarinetos/deadbeef-sharp/releases/tag/v0.2.0
[0.1.0]: https://github.com/klarinetos/deadbeef-sharp/releases/tag/v0.1.0

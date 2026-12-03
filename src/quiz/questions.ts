import {
  INTERVALS,
  addIntervals,
  formatTones,
  intervalWith,
  octavesCrossed,
  qualityNumberName,
  spelledIntervals,
  subtractIntervals,
  tonesLabel,
  type Interval,
  type SpelledInterval,
} from '../theory/intervals';
import {
  chordSymbol,
  degreeName,
  diatonicChord,
  isPracticalScale,
  keyName,
  scaleOf,
  type DiatonicChord,
  type Key,
  type KeyMode,
  type SeventhQuality,
  type TriadQuality,
} from '../theory/keys';
import { noteKey, noteName, notesFor, type AccidentalSet, type Naming } from '../theory/notes';
import { intervalNames, respellings } from './answers';
import { RANGE_MAX_NUMBER, selectedIntervals, toneIntervals } from './modeOptions';
import type {
  AnswerPart,
  ArithmeticOptions,
  Choice,
  ChoiceLayout,
  ChordOptions,
  ModeId,
  Question,
  Rng,
  Settings,
} from './types';

/** The octave number shown for the lower note when notes need octave numbers, as in C4 → E5. */
const ROOT_OCTAVE = 4;

function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)];
}

function choicePart(layout: ChoiceLayout, choices: Choice[], answerKey: string): AnswerPart[] {
  return [{ id: 'answer', label: 'Answer', kind: 'choice', layout, choices, answerKey }];
}

function intervalLabel(interval: Interval): string {
  return `${interval.id} (${interval.name})`;
}

function intervalChoices(intervals: readonly Interval[]): Choice[] {
  return intervals.map((interval) => ({
    key: interval.id,
    label: interval.id,
    detail: interval.name,
    longLabel: intervalLabel(interval),
  }));
}

/** Half a tone up to the largest interval in play. */
function toneChoices(intervals: readonly Interval[]): Choice[] {
  const largest = Math.max(...intervals.map((interval) => interval.semitones));
  return Array.from({ length: largest }, (_, i) => {
    const semitones = i + 1;
    return { key: String(semitones), label: formatTones(semitones), longLabel: tonesLabel(semitones) };
  });
}

/** True when some interval in play is bigger than an octave, so answers can be too. */
function reachesPastOctave(intervals: readonly Interval[]): boolean {
  return intervals.some((interval) => interval.number > 8);
}

/** The answer to a tone question, as buttons or the tone counter, depending on the input settings. */
function tonesAnswer(settings: Settings, semitones: number, intervals: readonly Interval[]): AnswerPart[] {
  if (settings.input.tones === 'buttons') return choicePart('tones', toneChoices(intervals), String(semitones));
  return [
    { id: 'answer', label: 'Answer', kind: 'tones', answerKey: String(semitones), wide: reachesPastOctave(intervals) },
  ];
}

const QUALITY_WORDS = { A: 'augmented', d: 'diminished' } as const;

interface IntervalAnswer {
  parts: AnswerPart[];
  answerLabel: string;
  /** Shown with the question when it's a respelling challenge. */
  badge?: string;
}

/**
 * The answer to an interval question, as buttons, the interval counter, or a
 * respelling challenge, depending on the input settings.
 *
 * @param buttons the intervals to offer when answering with buttons
 * @param sizeOnly any interval of the right size counts, as when the question only gives a size
 * @param canChallenge whether this question may become a respelling challenge. Questions with
 *   spelled notes can't, since the notes fix the spelling: C → E is a major 3rd, never a d4.
 */
function intervalAnswer(
  settings: Settings,
  rng: Rng,
  answer: Interval,
  buttons: readonly Interval[],
  sizeOnly: boolean,
  canChallenge: boolean,
): IntervalAnswer {
  if (settings.input.intervals === 'buttons') {
    return { parts: choicePart('interval', intervalChoices(buttons), answer.id), answerLabel: intervalLabel(answer) };
  }

  const sameSize = INTERVALS.filter((interval) => interval.semitones === answer.semitones);
  const plainAnswers = sizeOnly ? sameSize : [answer];
  const wide = reachesPastOctave(buttons);

  if (canChallenge && settings.input.challenge && rng() * 100 < settings.input.challengeChance) {
    const excluded = plainAnswers.map((interval) => interval.id);
    const options = {
      A: respellings('A', answer.semitones, excluded),
      d: respellings('d', answer.semitones, excluded),
    };
    // Answers with no single augmented or diminished respelling stay normal questions.
    if (options.A.length > 0 || options.d.length > 0) {
      const preset = rng() < 0.5 ? 'A' : 'd';
      const required = options[preset].length > 0 ? preset : preset === 'A' ? 'd' : 'A';
      const label = options[required]
        .map((key) => `${key} (${qualityNumberName(required, Number(key.slice(1)))})`)
        .join(' or ');
      return {
        parts: [
          {
            id: 'answer',
            label: 'Answer',
            kind: 'interval',
            answerKey: options[required][0],
            challenge: { preset, excluded, semitones: answer.semitones },
            wide,
            answerNames: namesOf(options[required]),
          },
        ],
        answerLabel: required === preset ? label : `${label}. There's no ${QUALITY_WORDS[preset]} way to spell it`,
        badge: `Challenge: answer with ${preset === 'A' ? 'an' : 'a'} ${QUALITY_WORDS[preset]} interval. Switch only if there isn't one.`,
      };
    }
  }

  return {
    parts: [
      {
        id: 'answer',
        label: 'Answer',
        kind: 'interval',
        answerKey: answer.id,
        acceptSameSize: sizeOnly,
        wide,
        answerNames: counterNames(plainAnswers.map((interval) => interval.id)),
      },
    ],
    answerLabel: plainAnswers.map(intervalLabel).join(' or '),
  };
}

/** "Major 3rd", or "Minor 3rd or Augmented 2nd": interval keys by their full names. */
function namesOf(keys: readonly string[]): string {
  return keys.map((key) => intervalNames(key)?.name ?? key).join(' or ');
}

/** The counter enters the tritone as a diminished 5th, so the correction names it that way. */
const AS_ENTERED: Record<string, string> = { A4: 'd5', A11: 'd12' };

function counterNames(keys: readonly string[]): string {
  return namesOf([...new Set(keys.map((key) => AS_ENTERED[key] ?? key))]);
}

export type Operation = 'add' | 'subtract';

interface ArithmeticProblem {
  a: Interval;
  b: Interval;
  result: Interval;
}

const arithmeticCache = new Map<string, readonly ArithmeticProblem[]>();

/**
 * Every sum or difference of two intervals where both intervals and the result
 * are within the chosen range and are intervals the trainer knows. That leaves
 * out results such as unisons, octaves, and unusual ones like a diminished 3rd.
 */
export function arithmeticProblems(operation: Operation, options: ArithmeticOptions): readonly ArithmeticProblem[] {
  const cacheKey = `${operation}:${options.range}`;
  let problems = arithmeticCache.get(cacheKey);
  if (!problems) {
    const inRange = INTERVALS.filter((interval) => interval.number <= RANGE_MAX_NUMBER[options.range]);
    const allowed = new Set(inRange);
    problems = inRange.flatMap((a) =>
      inRange.flatMap((b) => {
        const { number, semitones } = operation === 'add' ? addIntervals(a, b) : subtractIntervals(a, b);
        const result = intervalWith(number, semitones);
        return result && allowed.has(result) ? [{ a, b, result }] : [];
      }),
    );
    arithmeticCache.set(cacheKey, problems);
  }
  return problems;
}

function arithmeticQuestion(operation: Operation, settings: Settings, rng: Rng): Question {
  const withArticle = (name: string) => `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
  const options =
    operation === 'add' ? settings.modeOptions.intervalAddition : settings.modeOptions.intervalSubtraction;
  const { a, b, result } = pick(arithmeticProblems(operation, options), rng);
  const sign = operation === 'add' ? '+' : '−';
  const word = operation === 'add' ? 'plus' : 'minus';
  const modeId = operation === 'add' ? 'intervalAddition' : 'intervalSubtraction';
  const inRange = INTERVALS.filter((interval) => interval.number <= RANGE_MAX_NUMBER[options.range]);
  return {
    modeId,
    intervalId: result.id,
    signature: `${modeId}:${a.id}:${b.id}`,
    title: operation === 'add' ? 'Add the intervals' : 'Subtract the intervals',
    prompt: `${a.id} ${sign} ${b.id}`,
    hint: `What is ${withArticle(a.name.toLowerCase())} ${word} ${withArticle(b.name.toLowerCase())}?`,
    text: `${a.id} ${sign} ${b.id} = ?`,
    tip: operation === 'subtract' ? '(Remember: an interval minus itself equals a unison)' : undefined,
    ...intervalAnswer(settings, rng, result, inRange, false, true),
  };
}

function pickSpelledInterval(accidentals: AccidentalSet, intervals: readonly Interval[], rng: Rng): SpelledInterval {
  const allowed = new Set(intervals.map((interval) => interval.id));
  return pick(
    spelledIntervals(accidentals).filter((pair) => allowed.has(pair.interval.id)),
    rng,
  );
}

/** Note buttons laid out with one column per letter and one row per accidental, sharps on top. */
export function noteChoices(accidentals: AccidentalSet, naming: Naming): Choice[] {
  const rowOrder = [1, 0, -1].filter(
    (accidental) => !(accidental === 1 && accidentals === 'flats') && !(accidental === -1 && accidentals === 'sharps'),
  );
  return notesFor(accidentals).map((note) => ({
    key: noteKey(note),
    label: noteName(note, naming),
    row: rowOrder.indexOf(note.accidental) + 1,
    column: note.letter + 1,
  }));
}

const TRIAD_CHOICES: Choice[] = (['major', 'minor', 'diminished', 'augmented'] as TriadQuality[]).map((quality) => ({
  key: quality,
  label: quality.charAt(0).toUpperCase() + quality.slice(1),
  longLabel: quality,
}));

/** Button labels in chord-symbol style; feedback and results still spell out "minor 7th" and so on. */
const SEVENTH_LABELS: Record<SeventhQuality, string> = { major: 'Maj7', minor: '7', diminished: 'dim7' };

const SEVENTH_CHOICES: Choice[] = (['major', 'minor', 'diminished'] as SeventhQuality[]).map((quality) => ({
  key: quality,
  label: SEVENTH_LABELS[quality],
  longLabel: `${quality} 7th`,
}));

interface KeyedChord {
  key: Key;
  scale: ReturnType<typeof scaleOf>;
  chord: DiatonicChord;
}

/**
 * Every key and degree the chord options allow, where the key's tonic and the
 * chord's root are both spellings the accidental setting allows.
 */
function chordPool(options: ChordOptions, accidentals: AccidentalSet): KeyedChord[] {
  const allowed = new Set(notesFor(accidentals).map(noteKey));
  const modes: KeyMode[] = options.keys === 'both' ? ['major', 'minor'] : [options.keys];
  return notesFor(accidentals).flatMap((tonic) =>
    modes.flatMap((mode) => {
      const key = { tonic, mode };
      const scale = scaleOf(key, options.minorForm);
      if (!isPracticalScale(scale)) return [];
      return options.degrees
        .map((degree) => ({ key, scale, chord: diatonicChord(scale, degree) }))
        .filter(({ chord }) => allowed.has(noteKey(chord.root)));
    }),
  );
}

function degreeToChordQuestion(options: ChordOptions, accidentals: AccidentalSet, naming: Naming, rng: Rng): Question {
  const { key, scale, chord } = pick(chordPool(options, accidentals), rng);
  const degree = degreeName(chord.degree, scale);
  const keyText = keyName(key, naming);
  const chordKind = options.sevenths ? 'seventh chord' : 'triad';
  const answerWords = [noteName(chord.root, naming), chord.triad];
  if (options.sevenths) answerWords.push(`${chord.seventh} 7th`);

  const parts: AnswerPart[] = [
    {
      id: 'root',
      label: 'Root',
      kind: 'choice',
      layout: 'note',
      choices: noteChoices(accidentals, naming),
      answerKey: noteKey(chord.root),
    },
    { id: 'triad', label: 'Quality', kind: 'choice', layout: 'list', choices: TRIAD_CHOICES, answerKey: chord.triad },
  ];
  if (options.sevenths) {
    parts.push({
      id: 'seventh',
      label: 'Seventh',
      kind: 'choice',
      layout: 'list',
      choices: SEVENTH_CHOICES,
      answerKey: chord.seventh,
    });
  }

  return {
    modeId: 'degreeToChord',
    signature: `degreeToChord:${noteKey(key.tonic)}:${key.mode}:${chord.degree}`,
    title: 'Name the chord',
    prompt: `${degree} of ${keyText}`,
    hint: `Name the ${degree.toLowerCase()} ${chordKind} in ${keyText}.`,
    text: `${degree} ${chordKind} of ${keyText}`,
    parts,
    answerLabel: `${answerWords.join(', ')} (${chordSymbol(chord, naming, options.sevenths)})`,
  };
}

export function makeQuestion(modeId: ModeId, settings: Settings, rng: Rng): Question {
  const naming: Naming = settings.naming === 'both' ? pick(['letters', 'solfege'], rng) : settings.naming;
  const accidentals: AccidentalSet =
    settings.accidentals === 'random' ? pick(['sharps', 'flats'], rng) : settings.accidentals;
  const options = settings.modeOptions;

  switch (modeId) {
    case 'findNote': {
      const { root, interval, upper } = pickSpelledInterval(accidentals, selectedIntervals(options.findNote), rng);
      const rootName = noteName(root, naming);
      return {
        modeId,
        intervalId: interval.id,
        signature: `${modeId}:${noteKey(root)}:${interval.id}`,
        title: 'Find the note',
        prompt: `${interval.name} above ${rootName}`,
        hint: `Which note is a ${interval.name.toLowerCase()} above ${rootName}?`,
        text: `${interval.name} above ${rootName}`,
        parts: choicePart('note', noteChoices(accidentals, naming), noteKey(upper)),
        answerLabel: noteName(upper, naming),
      };
    }

    case 'nameInterval': {
      const intervals = selectedIntervals(options.nameInterval);
      const { root, interval, upper } = pickSpelledInterval(accidentals, intervals, rng);
      const rootName = noteName(root, naming);
      const upperName = noteName(upper, naming);
      return {
        modeId,
        intervalId: interval.id,
        signature: `${modeId}:${noteKey(root)}:${interval.id}`,
        title: 'Name the interval',
        prompt: `${rootName} → ${upperName}`,
        hint: `What is the interval from ${rootName} up to ${upperName}?`,
        text: `${rootName} up to ${upperName}: which interval?`,
        ...intervalAnswer(settings, rng, interval, intervals, false, false),
      };
    }

    case 'notesToTones': {
      const intervals = toneIntervals(options.notesToTones);
      const { root, interval, upper } = pickSpelledInterval(accidentals, intervals, rng);
      // Beyond an octave, the same two note names could be a 3rd or a 10th apart, so show octave numbers.
      const withOctaves = options.notesToTones.range !== 'octave';
      const rootName = noteName(root, naming) + (withOctaves ? ROOT_OCTAVE : '');
      const upperName = noteName(upper, naming) + (withOctaves ? ROOT_OCTAVE + octavesCrossed(root, interval) : '');
      return {
        modeId,
        intervalId: interval.id,
        signature: `${modeId}:${noteKey(root)}:${interval.id}`,
        title: 'How many tones apart?',
        prompt: `${rootName} → ${upperName}`,
        hint: `How many tones is it from ${rootName} up to ${upperName}?`,
        text: `${rootName} up to ${upperName}: how many tones?`,
        parts: tonesAnswer(settings, interval.semitones, intervals),
        answerLabel: tonesLabel(interval.semitones),
      };
    }

    case 'intervalToTones': {
      const intervals = toneIntervals(options.intervalToTones);
      const interval = pick(intervals, rng);
      return {
        modeId,
        intervalId: interval.id,
        signature: `${modeId}:${interval.id}`,
        title: 'How many tones?',
        prompt: interval.name,
        hint: `How many tones does a ${interval.name.toLowerCase()} span?`,
        text: `${interval.name}: how many tones?`,
        parts: tonesAnswer(settings, interval.semitones, intervals),
        answerLabel: tonesLabel(interval.semitones),
      };
    }

    case 'tonesToInterval': {
      const intervals = toneIntervals(options.tonesToInterval);
      const interval = pick(intervals, rng);
      const tones = tonesLabel(interval.semitones);
      // With buttons, offer one interval per size so there's exactly one right button: for
      // 3 tones that's A4 or d5, picked at random. The counter accepts any interval of the right size.
      const sizes = [...new Set(intervals.map((candidate) => candidate.semitones))];
      const buttons = sizes.map((size) =>
        size === interval.semitones
          ? interval
          : pick(
              intervals.filter((candidate) => candidate.semitones === size),
              rng,
            ),
      );
      return {
        modeId,
        intervalId: interval.id,
        signature: `${modeId}:${interval.semitones}`,
        title: 'Name the interval',
        prompt: tones,
        hint: `Which interval spans ${tones}?`,
        text: `${tones}: which interval?`,
        ...intervalAnswer(settings, rng, interval, buttons, true, true),
      };
    }

    case 'intervalAddition':
      return arithmeticQuestion('add', settings, rng);

    case 'intervalSubtraction':
      return arithmeticQuestion('subtract', settings, rng);

    case 'degreeToChord':
      return degreeToChordQuestion(options.degreeToChord, accidentals, naming, rng);
  }
}

/** Makes a question, avoiding an exact repeat of the previous one where possible. */
export function makeFreshQuestion(
  modeId: ModeId,
  settings: Settings,
  rng: Rng,
  previousSignature: string | null,
): Question {
  let question = makeQuestion(modeId, settings, rng);
  for (let attempt = 0; attempt < 10 && question.signature === previousSignature; attempt++) {
    question = makeQuestion(modeId, settings, rng);
  }
  return question;
}

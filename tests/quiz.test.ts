import { describe, expect, it } from 'vitest';
import { INTERVALS } from '../src/theory/intervals';
import { MODE_IDS } from '../src/quiz/modes';
import { createModePicker } from '../src/quiz/picker';
import { MAX_WHOLE_TONES, describeAnswer, initialKey, isCorrect } from '../src/quiz/answers';
import { arithmeticProblems, makeFreshQuestion, makeQuestion } from '../src/quiz/questions';
import { DEFAULT_SETTINGS, oddsAreEqual, sanitizeSettings, startProblem, stepCount } from '../src/quiz/settings';
import type { AnswerPart, Choice, ModeId, Rng, Settings } from '../src/quiz/types';

/** A small deterministic random number generator (mulberry32). */
function seeded(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function settingsWith(overrides: Partial<Settings>): Settings {
  return { ...DEFAULT_SETTINGS, ...overrides };
}

function choicesOf(part: AnswerPart): Choice[] {
  if (part.kind !== 'choice') throw new Error(`Expected a button part, got ${part.kind}`);
  return part.choices;
}

describe('makeQuestion', () => {
  const namings = ['letters', 'solfege', 'both'] as const;
  const accidentalSettings = ['sharps', 'flats', 'both', 'random'] as const;

  it('always offers the correct answer among the choices, in every part', () => {
    const rng = seeded(1);
    const chordSettings = [
      DEFAULT_SETTINGS.modeOptions.degreeToChord,
      { keys: 'both', minorForm: 'harmonic', sevenths: true, degrees: [1, 2, 3, 4, 5, 6, 7] },
      { keys: 'minor', minorForm: 'natural', sevenths: true, degrees: [1, 2, 3, 4, 5, 6, 7] },
    ] as const;
    for (const modeId of MODE_IDS) {
      for (const naming of namings) {
        for (const accidentals of accidentalSettings) {
          for (const degreeToChord of chordSettings) {
            const settings = settingsWith({
              naming,
              accidentals,
              modeOptions: { ...DEFAULT_SETTINGS.modeOptions, degreeToChord: { ...degreeToChord, degrees: [...degreeToChord.degrees] } },
            });
            for (let i = 0; i < 20; i++) {
              const question = makeQuestion(modeId, settings, rng);
              for (const part of question.parts) {
                if (part.kind === 'choice') {
                  const keys = part.choices.map((choice) => choice.key);
                  expect(keys).toContain(part.answerKey);
                  expect(new Set(keys).size).toBe(keys.length);
                } else {
                  expect(isCorrect(part, part.answerKey)).toBe(true);
                }
              }
            }
          }
        }
      }
    }
  });

  it('never shows flats with sharps only, or sharps with flats only', () => {
    const rng = seeded(2);
    for (const [accidentals, forbidden] of [
      ['sharps', '♭'],
      ['flats', '♯'],
    ] as const) {
      const settings = settingsWith({ accidentals });
      for (let i = 0; i < 200; i++) {
        const question = makeQuestion('findNote', settings, rng);
        expect(question.prompt).not.toContain(forbidden);
        expect(question.answerLabel).not.toContain(forbidden);
        for (const choice of choicesOf(question.parts[0])) expect(choice.label).not.toContain(forbidden);
      }
    }
  });

  it('keeps each "random" question to a single kind of accidental', () => {
    const rng = seeded(3);
    const settings = settingsWith({ accidentals: 'random' });
    for (let i = 0; i < 200; i++) {
      const question = makeQuestion('nameInterval', settings, rng);
      expect(question.prompt.includes('♯') && question.prompt.includes('♭')).toBe(false);
    }
  });

  it('uses solfège names when asked', () => {
    const question = makeQuestion('findNote', settingsWith({ naming: 'solfege' }), seeded(4));
    expect(question.prompt).toMatch(/(Do|Re|Mi|Fa|Sol|La|Si)[♯♭]?$/);
  });

  it('answers tone questions in semitones', () => {
    const rng = seeded(5);
    for (let i = 0; i < 50; i++) {
      const question = makeQuestion('intervalToTones', DEFAULT_SETTINGS, rng);
      const semitones = Number(question.parts[0].answerKey);
      expect(semitones).toBeGreaterThanOrEqual(1);
      expect(semitones).toBeLessThanOrEqual(12);
    }
  });
});

describe('question type options', () => {
  function withOptions(modeOptions: Partial<Settings['modeOptions']>): Settings {
    return settingsWith({ modeOptions: { ...DEFAULT_SETTINGS.modeOptions, ...modeOptions } });
  }

  it('only asks about the checked intervals', () => {
    const rng = seeded(10);
    const settings = withOptions({
      findNote: { intervals: ['m3', 'P5'] },
      nameInterval: { intervals: ['A4', 'd5', 'M7'] },
    });
    for (let i = 0; i < 200; i++) {
      expect(['m3', 'P5']).toContain(makeQuestion('findNote', settings, rng).intervalId);
      const question = makeQuestion('nameInterval', settings, rng);
      expect(['A4', 'd5', 'M7']).toContain(question.intervalId);
      expect(question.parts[0].kind).toBe('interval');
    }
  });

  it('works with every single interval checked on its own, for every accidental setting', () => {
    const rng = seeded(11);
    for (const id of DEFAULT_SETTINGS.modeOptions.findNote.intervals) {
      for (const accidentals of ['sharps', 'flats', 'both', 'random'] as const) {
        const settings = { ...withOptions({ findNote: { intervals: [id] } }), accidentals };
        expect(makeQuestion('findNote', settings, rng).intervalId).toBe(id);
      }
    }
  });

  it('keeps tone questions within the chosen range and numbers', () => {
    const rng = seeded(12);
    const cases = [
      { range: 'octave', numbers: 'all', max: 7, parity: null },
      { range: 'thirteenth', numbers: 'odd', max: 13, parity: 1 },
      { range: 'twoOctaves', numbers: 'even', max: 14, parity: 0 },
    ] as const;
    for (const { range, numbers, max, parity } of cases) {
      const settings = withOptions({
        notesToTones: { range, numbers },
        intervalToTones: { range, numbers },
      });
      for (const modeId of ['notesToTones', 'intervalToTones'] as const) {
        const seen = new Set<number>();
        for (let i = 0; i < 300; i++) {
          const question = makeQuestion(modeId, settings, rng);
          const number = INTERVALS.find((interval) => interval.id === question.intervalId)!.number;
          expect(number).toBeLessThanOrEqual(max);
          expect(number).not.toBe(8);
          if (parity !== null) expect(number % 2).toBe(parity);
          seen.add(number);
        }
        expect(Math.max(...seen)).toBe(max - (parity === null || max % 2 === parity ? 0 : 1));
      }
    }
  });

  it('adds octave numbers to notes only when the range goes past an octave', () => {
    const rng = seeded(13);
    const within = makeQuestion('notesToTones', DEFAULT_SETTINGS, rng);
    expect(within.prompt).not.toMatch(/\d/);
    const beyond = makeQuestion('notesToTones', withOptions({ notesToTones: { range: 'twoOctaves', numbers: 'all' } }), rng);
    expect(beyond.prompt).toMatch(/^\D+4 → \D+[456]$/);
  });

  it('answers tone questions with the tone counter, whatever the range', () => {
    const settings = withOptions({ intervalToTones: { range: 'thirteenth', numbers: 'all' } });
    const question = makeQuestion('intervalToTones', settings, seeded(14));
    expect(question.parts[0].kind).toBe('tones');
    expect(Number(question.parts[0].answerKey)).toBeLessThanOrEqual(MAX_WHOLE_TONES * 2);
  });
});

describe('tones to interval questions', () => {
  it('accepts any interval of the right size, and nothing else', () => {
    const rng = seeded(30);
    const settings = settingsWith({
      modeOptions: { ...DEFAULT_SETTINGS.modeOptions, tonesToInterval: { range: 'octave', numbers: 'all' } },
    });
    for (let i = 0; i < 300; i++) {
      const question = makeQuestion('tonesToInterval', settings, rng);
      const part = question.parts[0];
      if (part.answerKey !== 'A4' && part.answerKey !== 'd5') continue;
      // 3 tones: both spellings count, and the feedback names both.
      expect(isCorrect(part, 'A4')).toBe(true);
      expect(isCorrect(part, 'd5')).toBe(true);
      expect(isCorrect(part, '5')).toBe(false);
      expect(question.answerLabel).toBe('A4 (Augmented 4th) or d5 (Diminished 5th)');
      return;
    }
    throw new Error('Never asked about 3 tones');
  });
});

describe('interval addition and subtraction questions', () => {
  const RANGES = ['octave', 'twoOctaves'] as const;
  const MAX = { octave: 7, twoOctaves: 14 };

  const find = (operation: 'add' | 'subtract', a: string, b: string) =>
    arithmeticProblems(operation, { range: 'twoOctaves' }).find(
      (problem) => problem.a.id === a && problem.b.id === b,
    )?.result.id;

  it('adds intervals correctly', () => {
    expect(find('add', 'M3', 'm3')).toBe('P5');
    expect(find('add', 'm3', 'm3')).toBe('d5');
    expect(find('add', 'P4', 'M2')).toBe('P5');
    expect(find('add', 'M6', 'P5')).toBe('M10');
    expect(find('add', 'M9', 'm3')).toBe('P11');
    expect(find('add', 'M6', 'M3')).toBeUndefined(); // an augmented octave, not something the trainer asks about
  });

  it('subtracts intervals correctly', () => {
    expect(find('subtract', 'P5', 'M3')).toBe('m3');
    expect(find('subtract', 'M7', 'P5')).toBe('M3');
    expect(find('subtract', 'P12', 'M3')).toBe('m10');
    expect(find('subtract', 'M3', 'P5')).toBeUndefined(); // the result would be below a unison
  });

  it('keeps both intervals and the answer within the range', () => {
    for (const operation of ['add', 'subtract'] as const) {
      for (const range of RANGES) {
        const problems = arithmeticProblems(operation, { range });
        expect(problems.length).toBeGreaterThan(0);
        for (const { a, b, result } of problems) {
          expect(Math.max(a.number, b.number, result.number)).toBeLessThanOrEqual(MAX[range]);
        }
      }
    }
  });

  it('reaches past the octave when the range allows it', () => {
    const subtractions = arithmeticProblems('subtract', { range: 'twoOctaves' });
    expect(subtractions.some(({ a }) => a.number > 8)).toBe(true);
  });

  it('never has a unison or an octave as the answer', () => {
    for (const operation of ['add', 'subtract'] as const) {
      for (const { result } of arithmeticProblems(operation, { range: 'twoOctaves' })) {
        expect([1, 8, 15]).not.toContain(result.number);
      }
    }
  });

  it('asks addition and subtraction as separate question types', () => {
    const added = makeQuestion('intervalAddition', DEFAULT_SETTINGS, seeded(31));
    expect(added.prompt).toMatch(/^\S+ \+ \S+$/);
    expect(added.parts[0].kind).toBe('interval');
    const subtracted = makeQuestion('intervalSubtraction', DEFAULT_SETTINGS, seeded(32));
    expect(subtracted.prompt).toMatch(/^\S+ − \S+$/);
    expect(subtracted.modeId).toBe('intervalSubtraction');
    expect(subtracted.tip).toBe('(Remember: an interval minus itself equals a unison)');
    expect(added.tip).toBeUndefined();
  });
});

describe('answer inputs', () => {
  const part = (answerKey: string, acceptSameSize = false): AnswerPart => ({
    id: 'answer',
    label: 'Answer',
    kind: 'interval',
    answerKey,
    acceptSameSize,
    answerNames: '',
  });

  it('treats no quality as major or perfect', () => {
    expect(isCorrect(part('M3'), '3')).toBe(true);
    expect(isCorrect(part('P5'), '5')).toBe(true);
    expect(isCorrect(part('m3'), '3')).toBe(false);
    expect(isCorrect(part('m3'), 'm3')).toBe(true);
    expect(isCorrect(part('A4'), 'A4')).toBe(true);
    // An augmented 4th and a diminished 5th count as the same answer.
    expect(isCorrect(part('d5'), 'A4')).toBe(true);
    expect(isCorrect(part('A4'), 'd5')).toBe(true);
    expect(isCorrect(part('d5'), 'P5')).toBe(false);
  });

  it('marks impossible intervals wrong and says so', () => {
    expect(isCorrect(part('P5', true), 'm5')).toBe(false);
    expect(describeAnswer(part('P5'), 'm5')).toBe('Minor 5th (not an interval)');
    expect(describeAnswer(part('P5'), '5')).toBe('P5 (Perfect 5th)');
    expect(describeAnswer(part('P5'), 'd12')).toBe('d12 (Diminished 12th)');
  });

  it('describes tone answers', () => {
    const tones: AnswerPart = { id: 'answer', label: 'Answer', kind: 'tones', answerKey: '7' };
    expect(isCorrect(tones, '7')).toBe(true);
    expect(isCorrect(tones, '6')).toBe(false);
    expect(describeAnswer(tones, '7')).toBe('3½ tones');
    expect(describeAnswer(tones, '0')).toBe('0 tones');
  });

  it('starts inputs at zero tones and a unison', () => {
    expect(initialKey({ id: 'answer', label: 'Answer', kind: 'tones', answerKey: '7' })).toBe('0');
    expect(initialKey(part('M3'))).toBe('1');
  });
});

describe('degree to chord questions', () => {
  function chordSettings(degreeToChord: Partial<Settings['modeOptions']['degreeToChord']>): Settings {
    return settingsWith({
      modeOptions: {
        ...DEFAULT_SETTINGS.modeOptions,
        degreeToChord: { ...DEFAULT_SETTINGS.modeOptions.degreeToChord, ...degreeToChord },
      },
    });
  }

  it('asks for root and quality, plus the 7th when sevenths are on', () => {
    const triad = makeQuestion('degreeToChord', chordSettings({ sevenths: false }), seeded(20));
    expect(triad.parts.map((part) => part.id)).toEqual(['root', 'triad']);
    const seventh = makeQuestion('degreeToChord', chordSettings({ sevenths: true }), seeded(20));
    expect(seventh.parts.map((part) => part.id)).toEqual(['root', 'triad', 'seventh']);
  });

  it('only uses the chosen keys and degrees', () => {
    const rng = seeded(21);
    const settings = chordSettings({ keys: 'minor', minorForm: 'natural', degrees: [5, 7] });
    for (let i = 0; i < 200; i++) {
      const question = makeQuestion('degreeToChord', settings, rng);
      expect(question.prompt).toMatch(/^(Dominant|Subtonic) of .+ minor$/);
      // In natural minor the dominant is a minor chord and the subtonic a major one.
      const triad = question.parts[1].answerKey;
      expect(triad).toBe(question.prompt.startsWith('Dominant') ? 'minor' : 'major');
    }
  });

  it('gives the full answer with a chord symbol', () => {
    const rng = seeded(22);
    const settings = chordSettings({ keys: 'major', sevenths: true, degrees: [5] });
    for (let i = 0; i < 50; i++) {
      const question = makeQuestion('degreeToChord', settings, rng);
      expect(question.answerLabel).toMatch(/^\S+, major, minor 7th \(\S+7\)$/);
    }
  });
});

describe('makeFreshQuestion', () => {
  it('avoids repeating the previous question', () => {
    const rng = seeded(6);
    let previous: string | null = null;
    for (let i = 0; i < 200; i++) {
      const question = makeFreshQuestion('intervalToTones', DEFAULT_SETTINGS, rng, previous);
      expect(question.signature).not.toBe(previous);
      previous = question.signature;
    }
  });
});

describe('createModePicker', () => {
  it('cycles in order for round robin', () => {
    const pick = createModePicker(
      settingsWith({ order: 'roundRobin', modes: ['findNote', 'notesToTones'] }),
      seeded(7),
    );
    expect([pick(), pick(), pick(), pick()]).toEqual(['findNote', 'notesToTones', 'findNote', 'notesToTones']);
  });

  it('only picks selected types', () => {
    const pick = createModePicker(settingsWith({ order: 'random', modes: ['nameInterval'] }), seeded(8));
    for (let i = 0; i < 20; i++) expect(pick()).toBe('nameInterval');
  });

  it('follows custom odds, and never picks a type with zero odds', () => {
    const pick = createModePicker(
      settingsWith({
        order: 'random',
        customOdds: true,
        weights: { findNote: 3, nameInterval: 1, notesToTones: 0, intervalToTones: 0, tonesToInterval: 0, intervalAddition: 0, intervalSubtraction: 0, degreeToChord: 0 },
      }),
      seeded(9),
    );
    const counts: Record<ModeId, number> = {
      findNote: 0,
      nameInterval: 0,
      notesToTones: 0,
      intervalToTones: 0,
      tonesToInterval: 0,
      intervalAddition: 0,
      intervalSubtraction: 0,
      degreeToChord: 0,
    };
    for (let i = 0; i < 4000; i++) counts[pick()]++;
    expect(counts.notesToTones).toBe(0);
    expect(counts.intervalToTones).toBe(0);
    expect(counts.findNote / 4000).toBeCloseTo(0.75, 1);
  });
});

describe('settings', () => {
  it('falls back to defaults for missing or invalid values', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    const settings = sanitizeSettings({ modes: ['nope'], count: 7, naming: 'letters', weights: { findNote: -1 } });
    expect(settings.modes).toEqual([]);
    expect(sanitizeSettings({}).modes).toEqual(DEFAULT_SETTINGS.modes);
    expect(settings.count).toBe(DEFAULT_SETTINGS.count);
    expect(settings.weights.findNote).toBe(DEFAULT_SETTINGS.weights.findNote);
  });

  it('cleans up question type options', () => {
    const settings = sanitizeSettings({
      modeOptions: {
        findNote: { intervals: ['P5', 'P8', 'bogus', 'm3'] },
        nameInterval: { intervals: [] },
        notesToTones: { range: 'thirteenth', numbers: 'prime' },
      },
    });
    expect(settings.modeOptions.findNote.intervals).toEqual(['m3', 'P5']);
    expect(settings.modeOptions.nameInterval).toEqual(DEFAULT_SETTINGS.modeOptions.nameInterval);
    expect(settings.modeOptions.notesToTones).toEqual({ range: 'thirteenth', numbers: 'all' });
    expect(settings.modeOptions.intervalToTones).toEqual(DEFAULT_SETTINGS.modeOptions.intervalToTones);
  });

  it('keeps valid values', () => {
    const settings = sanitizeSettings({ modes: ['notesToTones'], count: 35, unlimited: true, accidentals: 'random' });
    expect(settings.modes).toEqual(['notesToTones']);
    expect(settings.count).toBe(35);
    expect(settings.unlimited).toBe(true);
    expect(settings.accidentals).toBe('random');
  });

  it('migrates the old infinite count and rejects counts off the 0-to-50 scale', () => {
    const old = sanitizeSettings({ count: 'infinite' });
    expect(old.unlimited).toBe(true);
    expect(old.count).toBe(DEFAULT_SETTINGS.count);
    for (const count of [-5, 7, 55, 60, '20']) {
      expect(sanitizeSettings({ count }).count).toBe(DEFAULT_SETTINGS.count);
    }
    expect(sanitizeSettings({ count: 50 }).count).toBe(50);
    expect(sanitizeSettings({ count: 0 }).count).toBe(0);
  });

  it('knows when custom odds are all the same', () => {
    const base = sanitizeSettings({ modes: ['findNote', 'nameInterval'], customOdds: true });
    expect(oddsAreEqual(base)).toBe(true);
    const weights = { ...base.weights, findNote: 3, nameInterval: 3, notesToTones: 7 };
    expect(oddsAreEqual({ ...base, weights })).toBe(true);
    expect(oddsAreEqual({ ...base, weights: { ...weights, nameInterval: 2 } })).toBe(false);
    expect(oddsAreEqual({ ...base, weights: { ...weights, findNote: 0, nameInterval: 0 } })).toBe(false);
    expect(oddsAreEqual({ ...base, modes: [] })).toBe(false);
  });

  it('keeps the AMOLED setting only when it is a boolean', () => {
    expect(sanitizeSettings({ amoled: true }).amoled).toBe(true);
    expect(sanitizeSettings({ amoled: 'yes' }).amoled).toBe(false);
  });

  it('steps the count by 5 or 10 and stops at 0 and 50', () => {
    expect(stepCount(10, 5)).toBe(15);
    expect(stepCount(45, 10)).toBe(50);
    expect(stepCount(50, 5)).toBe(50);
    expect(stepCount(5, -10)).toBe(0);
    expect(stepCount(5, -5)).toBe(0);
    expect(stepCount(0, -5)).toBe(0);
  });

  it('blocks starting with 0 questions unless unlimited', () => {
    const base = sanitizeSettings({ modes: ['findNote'] });
    expect(startProblem({ ...base, count: 0 })).not.toBeNull();
    expect(startProblem({ ...base, count: 0, unlimited: true })).toBeNull();
    expect(startProblem({ ...base, count: 5 })).toBeNull();
  });

  it('allows no question types to be selected, but blocks starting', () => {
    const settings = sanitizeSettings({ modes: [] });
    expect(settings.modes).toEqual([]);
    expect(startProblem(settings)).not.toBeNull();
  });

  it('blocks starting when every custom odd is zero', () => {
    const weights = { findNote: 0, nameInterval: 0, notesToTones: 0, intervalToTones: 0, tonesToInterval: 0, intervalAddition: 0, intervalSubtraction: 0, degreeToChord: 0 };
    expect(startProblem(settingsWith({ order: 'random', customOdds: true, weights }))).not.toBeNull();
    expect(startProblem(settingsWith({ order: 'random', customOdds: false, weights }))).toBeNull();
    expect(startProblem(settingsWith({ order: 'roundRobin', customOdds: true, weights }))).toBeNull();
  });

  it('converts the old order settings', () => {
    expect(sanitizeSettings({ order: 'uniform' })).toMatchObject({ order: 'random', customOdds: false });
    expect(sanitizeSettings({ order: 'weighted' })).toMatchObject({ order: 'random', customOdds: true });
    expect(sanitizeSettings({ order: 'roundRobin', customOdds: true })).toMatchObject({
      order: 'roundRobin',
      customOdds: true,
    });
  });
});

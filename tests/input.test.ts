import { describe, expect, it } from 'vitest';
import {
  alteredQuality,
  counterKey,
  gradeAnswer,
  initialKey,
  intervalNames,
  isCorrect,
  respellings,
} from '../src/quiz/answers';
import { makeQuestion } from '../src/quiz/questions';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../src/quiz/settings';
import type { AnswerPart, Choice, Rng, Settings } from '../src/quiz/types';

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

function withInput(input: Partial<Settings['input']>): Settings {
  return { ...DEFAULT_SETTINGS, input: { ...DEFAULT_SETTINGS.input, ...input } };
}

function choicesOf(part: AnswerPart): Choice[] {
  if (part.kind !== 'choice') throw new Error(`Expected a button part, got ${part.kind}`);
  return part.choices;
}

function interval(answerKey: string): AnswerPart {
  return { id: 'answer', label: 'Answer', kind: 'interval', answerKey, answerNames: '' };
}

function challenge(preset: 'A' | 'd', answer: string, semitones: number): AnswerPart {
  return {
    id: 'answer',
    label: 'Answer',
    kind: 'interval',
    answerKey: answer,
    challenge: { preset, excluded: [answer], semitones },
    answerNames: '',
  };
}

describe('interval counter toggle', () => {
  it('is min for 2nds, 3rds, 6ths, and 7ths, dim for 5ths, and absent for 4ths, unisons, and octaves', () => {
    expect([2, 3, 6, 7, 9, 10, 13, 14].map(alteredQuality)).toEqual(Array(8).fill('m'));
    expect([4, 11].map(alteredQuality)).toEqual([null, null]);
    expect([5, 12].map(alteredQuality)).toEqual(['d', 'd']);
    expect([1, 8, 15].map(alteredQuality)).toEqual([null, null, null]);
  });

  it('names the interval being built properly', () => {
    expect(intervalNames(counterKey(false, 5))).toEqual({ name: 'Perfect 5th', symbol: 'P5', valid: true });
    expect(intervalNames(counterKey(false, 3))).toEqual({ name: 'Major 3rd', symbol: 'M3', valid: true });
    expect(intervalNames(counterKey(true, 3))?.name).toBe('Minor 3rd');
    expect(intervalNames(counterKey(true, 4))?.name).toBe('Perfect 4th'); // no aug 4th on the counter
    expect(intervalNames(counterKey(true, 5))?.name).toBe('Diminished 5th');
    expect(intervalNames(counterKey(false, 8))?.name).toBe('Octave');
    expect(intervalNames(counterKey(false, 15))?.name).toBe('Double octave');
    expect(intervalNames('d8')?.name).toBe('Diminished octave');
    expect(intervalNames('d1')?.valid).toBe(false);
    expect(intervalNames(counterKey(false, 1))?.name).toBe('Unison');
    expect(intervalNames('A1')?.name).toBe('Augmented unison');
  });

  it('builds keys the grader understands', () => {
    expect(counterKey(true, 3)).toBe('m3');
    expect(counterKey(true, 4)).toBe('4');
    expect(counterKey(true, 5)).toBe('d5');
    expect(counterKey(false, 5)).toBe('5');
    expect(isCorrect(interval('m3'), counterKey(true, 3))).toBe(true);
    // The counter has no aug 4th: the tritone is entered as a diminished 5th (or 12th), which counts.
    expect(isCorrect(interval('A4'), counterKey(true, 5))).toBe(true);
    expect(isCorrect(interval('A11'), counterKey(true, 12))).toBe(true);
    expect(isCorrect(interval('A4'), counterKey(false, 4))).toBe(false);
    expect(isCorrect(interval('P5'), counterKey(false, 5))).toBe(true);
    expect(isCorrect(interval('M6'), counterKey(true, 6))).toBe(false);
  });
});

describe('respelling challenges', () => {
  it('finds the augmented or diminished respellings of an interval', () => {
    expect(respellings('A', 5, ['P4'])).toEqual(['A3']);
    expect(respellings('A', 2, ['M2'])).toEqual([]);
    expect(respellings('d', 2, ['M2'])).toEqual(['d3']);
    expect(respellings('d', 11, ['M7'])).toEqual(['d8']);
    expect(respellings('A', 1, ['m2'])).toEqual(['A1']);
    expect(respellings('d', 6, ['A4'])).toEqual(['d5']);
  });

  it('scores the preset quality when it works', () => {
    const part = challenge('A', 'P4', 5);
    expect(gradeAnswer(part, 'A3')).toBe('correct');
    expect(gradeAnswer(part, 'A4')).toBe('wrong');
  });

  it('scores a switch when the preset quality cannot work', () => {
    // No augmented interval is 2 semitones, so switching to d3 is right.
    expect(gradeAnswer(challenge('A', 'M2', 2), 'd3')).toBe('correct');
    // No diminished interval is 5 semitones, so switching to A3 is right.
    expect(gradeAnswer(challenge('d', 'P4', 5), 'A3')).toBe('correct');
  });

  it('gives no point for a right-sized answer after an unneeded switch', () => {
    // The answer is A4 and dim is preset: d5 works, so switching back to A4 earns nothing.
    const part = challenge('d', 'A4', 6);
    expect(gradeAnswer(part, 'd5')).toBe('correct');
    expect(gradeAnswer(part, 'A4')).toBe('noPoint');
    expect(gradeAnswer(part, 'A5')).toBe('wrong');
  });

  it('rejects the plain answer and anything not augmented or diminished', () => {
    const part = challenge('A', 'P4', 5);
    expect(gradeAnswer(part, 'P4')).toBe('wrong');
    expect(gradeAnswer(part, '4')).toBe('wrong');
    // The answer is A4 and aug is preset: A4 itself isn't a respelling, so you must switch to d5.
    const plain = challenge('A', 'A4', 6);
    expect(gradeAnswer(plain, 'A4')).toBe('wrong');
    expect(gradeAnswer(plain, 'd5')).toBe('correct');
  });

  it('starts the input on the preset quality', () => {
    expect(initialKey(challenge('d', 'M2', 2))).toBe('d1');
  });
});

describe('input settings', () => {
  it('uses buttons or counters as chosen', () => {
    const rng = seeded(40);
    const buttons = withInput({ intervals: 'buttons', tones: 'buttons' });
    expect(makeQuestion('nameInterval', buttons, rng).parts[0].kind).toBe('choice');
    expect(makeQuestion('intervalAddition', buttons, rng).parts[0].kind).toBe('choice');
    expect(makeQuestion('intervalToTones', buttons, rng).parts[0].kind).toBe('choice');
    const counters = withInput({ intervals: 'counter', tones: 'counter' });
    expect(makeQuestion('nameInterval', counters, rng).parts[0].kind).toBe('interval');
    expect(makeQuestion('intervalToTones', counters, rng).parts[0].kind).toBe('tones');
  });

  it('always includes the answer among the buttons, once', () => {
    const rng = seeded(41);
    const settings = withInput({ intervals: 'buttons', tones: 'buttons' });
    const modes = ['nameInterval', 'tonesToInterval', 'intervalAddition', 'intervalSubtraction', 'notesToTones'] as const;
    for (const modeId of modes) {
      for (let i = 0; i < 100; i++) {
        const part = makeQuestion(modeId, settings, rng).parts[0];
        const keys = choicesOf(part).map((choice) => choice.key);
        expect(keys.filter((key) => key === part.answerKey)).toHaveLength(1);
      }
    }
  });

  it('never makes Name the interval a challenge', () => {
    const rng = seeded(42);
    const settings = withInput({ challenge: true, challengeChance: 100 });
    for (let i = 0; i < 200; i++) {
      const part = makeQuestion('nameInterval', settings, rng).parts[0];
      expect(part.kind === 'interval' && part.challenge).toBeFalsy();
    }
  });

  it('makes solvable challenges when challenging is on', () => {
    const rng = seeded(43);
    const settings = withInput({ challenge: true, challengeChance: 100 });
    let challenges = 0;
    for (const modeId of ['tonesToInterval', 'intervalAddition', 'intervalSubtraction'] as const) {
      for (let i = 0; i < 200; i++) {
        const question = makeQuestion(modeId, settings, rng);
        const part = question.parts[0];
        if (part.kind !== 'interval' || !part.challenge) continue;
        challenges++;
        expect(gradeAnswer(part, part.answerKey)).toBe('correct');
        expect(question.badge).toMatch(/^Challenge: answer with (an augmented|a diminished) interval/);
      }
    }
    // Most questions become challenges; the rest have no single augmented or diminished respelling.
    expect(challenges).toBeGreaterThan(400);
  });

  it('roughly follows the chosen chance', () => {
    const rng = seeded(44);
    const settings = withInput({ challenge: true, challengeChance: 30 });
    let challenges = 0;
    for (let i = 0; i < 1000; i++) {
      const part = makeQuestion('intervalAddition', settings, rng).parts[0];
      if (part.kind === 'interval' && part.challenge) challenges++;
    }
    expect(challenges / 1000).toBeGreaterThan(0.2);
    expect(challenges / 1000).toBeLessThan(0.4);
  });

  it('makes no challenges when challenging is off', () => {
    const rng = seeded(45);
    for (let i = 0; i < 200; i++) {
      const part = makeQuestion('intervalSubtraction', DEFAULT_SETTINGS, rng).parts[0];
      expect(part.kind === 'interval' && part.challenge).toBeFalsy();
    }
  });

  it('offers the octave button only when answers can go past an octave', () => {
    const rng = seeded(46);
    const wide = (modeId: Parameters<typeof makeQuestion>[0], settings: Settings) => {
      const part = makeQuestion(modeId, settings, rng).parts[0];
      return part.kind !== 'choice' && part.wide === true;
    };
    const withRange = (range: 'octave' | 'twoOctaves'): Settings => ({
      ...DEFAULT_SETTINGS,
      modeOptions: {
        ...DEFAULT_SETTINGS.modeOptions,
        intervalToTones: { range: range === 'octave' ? 'octave' : 'thirteenth', numbers: 'all' },
        tonesToInterval: { range, numbers: 'all' },
        intervalAddition: { range },
        intervalSubtraction: { range },
      },
    });
    for (const modeId of ['intervalToTones', 'tonesToInterval', 'intervalAddition', 'intervalSubtraction'] as const) {
      expect(wide(modeId, withRange('octave'))).toBe(false);
      expect(wide(modeId, withRange('twoOctaves'))).toBe(true);
    }
    expect(wide('nameInterval', DEFAULT_SETTINGS)).toBe(false);
  });

  it('turns the old "up to a 13th" arithmetic range into two octaves', () => {
    const settings = sanitizeSettings({ modeOptions: { intervalAddition: { range: 'thirteenth' } } });
    expect(settings.modeOptions.intervalAddition.range).toBe('twoOctaves');
  });

  it('cleans up stored input settings', () => {
    expect(sanitizeSettings({}).input).toEqual(DEFAULT_SETTINGS.input);
    const input = sanitizeSettings({
      input: { intervals: 'buttons', tones: 'nope', challenge: true, challengeChance: 35, leftHanded: 'yes' },
    }).input;
    expect(input).toEqual({
      intervals: 'buttons',
      tones: 'counter',
      challenge: true,
      challengeChance: 50,
      leftHanded: false,
    });
    expect(sanitizeSettings({ input: { leftHanded: true } }).input.leftHanded).toBe(true);
  });
});

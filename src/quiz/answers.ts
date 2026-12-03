/** Checking and describing answers, including ones built with the tone and interval counters. */

import {
  intervalSize,
  isPerfectNumber,
  numberName,
  qualityNumberName,
  tonesLabel,
  type Quality,
} from '../theory/intervals';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
import type { AnswerPart, Grade } from './types';

/** The tone counter goes from 0 to this many whole tones; enough for a major 14th (11½ tones). */
export const MAX_WHOLE_TONES = 12;

/** The interval counter goes from a unison (1) to a double octave (15). */
export const MAX_INTERVAL_NUMBER = 15;

/** The quality the counter's one toggle switches to. */
export type AlteredQuality = 'm' | 'A' | 'd';

export const ALTERED_LABELS: Record<AlteredQuality, string> = { m: 'min', A: 'aug', d: 'dim' };

/**
 * What the counter's toggle does at each number. 2nds, 3rds, 6ths, and 7ths can be made
 * minor, and 5ths diminished. The tritone is always entered as a diminished 5th (the more
 * common name), and it also answers questions whose answer is an augmented 4th, so 4ths
 * have no toggle. Unisons and octaves have none either.
 */
export function alteredQuality(number: number): AlteredQuality | null {
  const simple = ((number - 1) % 7) + 1;
  if (simple === 1 || simple === 4) return null;
  if (simple === 5) return 'd';
  return 'm';
}

/** A tritone (3 tones, or an octave plus 3): an augmented 4th or diminished 5th, which count as the same. */
function isTritone(semitones: number | undefined): boolean {
  return semitones !== undefined && semitones % 12 === 6;
}

/** The key for a counter answer: "3" for a major 3rd, "m3" for a minor one, "A4" for an augmented 4th. */
export function counterKey(altered: boolean, number: number): string {
  const quality = altered ? alteredQuality(number) : null;
  return `${quality ?? ''}${number}`;
}

export function parseCounterKey(key: string): { altered: boolean; number: number } {
  const match = /^([Amd]?)(\d+)$/.exec(key);
  if (!match) return { altered: false, number: 1 };
  return { altered: match[1] !== '', number: Number(match[2]) };
}

export function parseChallengeKey(key: string): { quality: 'A' | 'd'; number: number } {
  const match = /^([Ad])(\d+)$/.exec(key);
  if (!match) return { quality: 'A', number: 1 };
  return { quality: match[1] as 'A' | 'd', number: Number(match[2]) };
}

/** Turns a key such as "m3", "P5", or "5" into a full quality and number. No letter means major or perfect. */
function resolveInterval(key: string): { quality: Quality; number: number } | undefined {
  const match = /^([PMmAd]?)(\d+)$/.exec(key);
  if (!match) return undefined;
  const number = Number(match[2]);
  const quality = (match[1] || (isPerfectNumber(number) ? 'P' : 'M')) as Quality;
  return { quality, number };
}

/**
 * The augmented or diminished intervals that span `semitones`, leaving out the
 * excluded ones. For 5 semitones and augmented, that's A3.
 */
export function respellings(quality: 'A' | 'd', semitones: number, excluded: readonly string[]): string[] {
  const keys: string[] = [];
  for (let number = 1; number <= MAX_INTERVAL_NUMBER; number++) {
    const key = `${quality}${number}`;
    if (intervalSize(quality, number) === semitones && !excluded.includes(key)) keys.push(key);
  }
  return keys;
}

/** The key each part starts with before the user does anything, or undefined for button parts. */
export function initialKey(part: AnswerPart): string | undefined {
  if (part.kind === 'tones') return '0';
  if (part.kind === 'interval') return part.challenge ? `${part.challenge.preset}1` : counterKey(false, 1);
  return undefined;
}

export function gradeAnswer(part: AnswerPart, key: string | undefined): Grade {
  if (key === undefined) return 'wrong';
  if (part.kind !== 'interval') return key === part.answerKey ? 'correct' : 'wrong';

  const given = resolveInterval(key);
  if (!given) return 'wrong';
  const givenSize = intervalSize(given.quality, given.number);

  if (part.challenge) {
    const { preset, excluded, semitones } = part.challenge;
    const givenKey = `${given.quality}${given.number}`;
    if (given.quality !== 'A' && given.quality !== 'd') return 'wrong';
    if (givenSize !== semitones) return 'wrong';
    if (given.quality === preset) return excluded.includes(givenKey) ? 'wrong' : 'correct';
    // Switching is only right when the preset quality has no respelling at all. A switch that
    // wasn't needed scores nothing, even when it lands on a right-sized interval.
    if (respellings(preset, semitones, excluded).length > 0) return 'noPoint';
    return excluded.includes(givenKey) ? 'wrong' : 'correct';
  }

  const expected = resolveInterval(part.answerKey);
  if (!expected) return 'wrong';
  // An augmented 4th and a diminished 5th answer each other: the counter only makes the d5.
  if (part.acceptSameSize || isTritone(intervalSize(expected.quality, expected.number))) {
    return givenSize !== undefined && givenSize === intervalSize(expected.quality, expected.number)
      ? 'correct'
      : 'wrong';
  }
  return given.quality === expected.quality && given.number === expected.number ? 'correct' : 'wrong';
}

export function isCorrect(part: AnswerPart, key: string | undefined): boolean {
  return gradeAnswer(part, key) === 'correct';
}

/**
 * The proper name and symbol of an interval key, such as "Perfect 5th" and "P5" for "5",
 * so the counter can show what the user is building. `valid` is false for combinations
 * that aren't intervals, such as a diminished unison.
 */
export function intervalNames(key: string): { name: string; symbol: string; valid: boolean } | undefined {
  const interval = resolveInterval(key);
  if (!interval) return undefined;
  return {
    // "Perfect" is redundant on unisons and octaves: they're always perfect unless altered.
    name: interval.quality === 'P' && [1, 8, 15].includes(interval.number)
      ? capitalize(numberName(interval.number))
      : qualityNumberName(interval.quality, interval.number),
    symbol: `${interval.quality}${interval.number}`,
    valid: intervalSize(interval.quality, interval.number) !== undefined,
  };
}

/** How an answer reads in feedback and on the results screen. */
export function describeAnswer(part: AnswerPart, key: string): string {
  switch (part.kind) {
    case 'choice': {
      const choice = part.choices.find((candidate) => candidate.key === key);
      return choice ? (choice.longLabel ?? choice.label) : key;
    }
    case 'tones':
      return tonesLabel(Number(key));
    case 'interval': {
      const interval = resolveInterval(key);
      if (!interval) return key;
      const name = qualityNumberName(interval.quality, interval.number);
      return intervalSize(interval.quality, interval.number) === undefined
        ? `${name} (not an interval)`
        : `${interval.quality}${interval.number} (${name})`;
    }
  }
}

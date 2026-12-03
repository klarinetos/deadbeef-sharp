import { SIMPLE_INTERVALS } from '../theory/intervals';
import { DEGREES } from '../theory/keys';
import {
  ARITHMETIC_RANGES,
  DEFAULT_MODE_OPTIONS,
  KEY_SETTINGS,
  MINOR_FORMS,
  NUMBER_FILTERS,
  TONE_RANGES,
} from './modeOptions';
import { MODE_IDS } from './modes';
import type {
  AccidentalSetting,
  ArithmeticOptions,
  GameMode,
  ChordOptions,
  InputSettings,
  InputStyle,
  IntervalOptions,
  ModeId,
  ModeOptions,
  NamingSetting,
  Order,
  Settings,
  ToneOptions,
} from './types';

/** 0 is allowed while choosing, but blocks starting (see startProblem). */
export const COUNT_MIN = 0;
export const COUNT_MAX = 50;
export const COUNT_STEP = 5;
export const ORDERS: readonly Order[] = ['roundRobin', 'random'];
export const NAMINGS: readonly NamingSetting[] = ['letters', 'solfege', 'both'];
export const ACCIDENTALS: readonly AccidentalSetting[] = ['sharps', 'flats', 'both', 'random'];
export const MAX_WEIGHT = 10;
export const INPUT_STYLES: readonly InputStyle[] = ['buttons', 'counter'];
export const CHALLENGE_CHANCE_STEP = 10;

export const GAME_MODES: readonly GameMode[] = ['classic', 'sprint'];
/** Sprint time limits, in seconds: up to 10 minutes. 0 is allowed while choosing, but blocks starting. */
export const SPRINT_MIN = 0;
export const SPRINT_MAX = 600;
export const SPRINT_STEP = 30;
/** A sprint has 1 to this many lives. */
export const MAX_LIVES = 5;

export const DEFAULT_SETTINGS: Settings = {
  gameMode: 'classic',
  sprintSeconds: 60,
  sprintLives: 3,
  modes: [...MODE_IDS],
  order: 'random',
  customOdds: false,
  weights: {
    findNote: 1,
    nameInterval: 1,
    notesToTones: 1,
    intervalToTones: 1,
    tonesToInterval: 1,
    intervalAddition: 1,
    intervalSubtraction: 1,
    degreeToChord: 1,
  },
  count: 10,
  unlimited: false,
  input: { intervals: 'counter', tones: 'counter', challenge: false, challengeChance: 50, leftHanded: false },
  naming: 'letters',
  accidentals: 'both',
  modeOptions: DEFAULT_MODE_OPTIONS,
  amoled: false,
};

const STORAGE_KEY = 'deadbeef-sharp:settings';

function oneOf<T>(options: readonly T[], value: unknown, fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

/** A number from min to max in steps of `step`. */
function onScale(value: unknown, min: number, max: number, step: number): value is number {
  return typeof value === 'number' && value >= min && value <= max && value % step === 0;
}

function validCount(value: unknown): value is number {
  return onScale(value, COUNT_MIN, COUNT_MAX, COUNT_STEP);
}

/** The count after a step of `delta`, stopping at the limits. */
export function stepCount(count: number, delta: number): number {
  return Math.min(COUNT_MAX, Math.max(COUNT_MIN, count + delta));
}

/** A sprint's time limit after a step of `delta` seconds, stopping at the limits. */
export function stepSprint(seconds: number, delta: number): number {
  return Math.min(SPRINT_MAX, Math.max(SPRINT_MIN, seconds + delta));
}

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
}

function sanitizeIntervalOptions(raw: unknown, fallback: IntervalOptions): IntervalOptions {
  const stored = asRecord(raw).intervals;
  const intervals = Array.isArray(stored)
    ? SIMPLE_INTERVALS.map((interval) => interval.id).filter((id) => stored.includes(id))
    : [];
  return { intervals: intervals.length > 0 ? intervals : [...fallback.intervals] };
}

function sanitizeToneOptions(raw: unknown, fallback: ToneOptions): ToneOptions {
  const input = asRecord(raw);
  return {
    range: oneOf(TONE_RANGES, input.range, fallback.range),
    numbers: oneOf(NUMBER_FILTERS, input.numbers, fallback.numbers),
  };
}

function sanitizeChordOptions(raw: unknown, fallback: ChordOptions): ChordOptions {
  const input = asRecord(raw);
  const stored = input.degrees;
  const degrees = Array.isArray(stored) ? DEGREES.filter((degree) => stored.includes(degree)) : [];
  return {
    keys: oneOf(KEY_SETTINGS, input.keys, fallback.keys),
    minorForm: oneOf(MINOR_FORMS, input.minorForm, fallback.minorForm),
    sevenths: typeof input.sevenths === 'boolean' ? input.sevenths : fallback.sevenths,
    degrees: degrees.length > 0 ? degrees : [...fallback.degrees],
  };
}

function sanitizeArithmeticOptions(raw: unknown, fallback: ArithmeticOptions): ArithmeticOptions {
  const input = asRecord(raw);
  // "Up to a 13th" used to be an option here; its closest replacement is two octaves.
  const range = input.range === 'thirteenth' ? 'twoOctaves' : input.range;
  return { range: oneOf(ARITHMETIC_RANGES, range, fallback.range) };
}

function sanitizeInputSettings(raw: unknown): InputSettings {
  const input = asRecord(raw);
  const fallback = DEFAULT_SETTINGS.input;
  const chance = input.challengeChance;
  const validChance =
    typeof chance === 'number' && chance >= CHALLENGE_CHANCE_STEP && chance <= 100 && chance % CHALLENGE_CHANCE_STEP === 0;
  return {
    intervals: oneOf(INPUT_STYLES, input.intervals, fallback.intervals),
    tones: oneOf(INPUT_STYLES, input.tones, fallback.tones),
    challenge: typeof input.challenge === 'boolean' ? input.challenge : fallback.challenge,
    challengeChance: validChance ? chance : fallback.challengeChance,
    leftHanded: typeof input.leftHanded === 'boolean' ? input.leftHanded : fallback.leftHanded,
  };
}

function sanitizeModeOptions(raw: unknown): ModeOptions {
  const input = asRecord(raw);
  return {
    findNote: sanitizeIntervalOptions(input.findNote, DEFAULT_MODE_OPTIONS.findNote),
    nameInterval: sanitizeIntervalOptions(input.nameInterval, DEFAULT_MODE_OPTIONS.nameInterval),
    notesToTones: sanitizeToneOptions(input.notesToTones, DEFAULT_MODE_OPTIONS.notesToTones),
    intervalToTones: sanitizeToneOptions(input.intervalToTones, DEFAULT_MODE_OPTIONS.intervalToTones),
    tonesToInterval: sanitizeToneOptions(input.tonesToInterval, DEFAULT_MODE_OPTIONS.tonesToInterval),
    intervalAddition: sanitizeArithmeticOptions(input.intervalAddition, DEFAULT_MODE_OPTIONS.intervalAddition),
    intervalSubtraction: sanitizeArithmeticOptions(input.intervalSubtraction, DEFAULT_MODE_OPTIONS.intervalSubtraction),
    degreeToChord: sanitizeChordOptions(input.degreeToChord, DEFAULT_MODE_OPTIONS.degreeToChord),
  };
}

/** Turns anything (such as stored JSON) into valid settings, falling back to defaults. */
export function sanitizeSettings(raw: unknown): Settings {
  const input = asRecord(raw) as Partial<Record<keyof Settings, unknown>>;

  // An empty list is kept: nothing selected is a valid state, it just can't be started.
  const modes = Array.isArray(input.modes)
    ? MODE_IDS.filter((id) => (input.modes as unknown[]).includes(id))
    : [...DEFAULT_SETTINGS.modes];

  const rawWeights = asRecord(input.weights);
  const weights = Object.fromEntries(
    MODE_IDS.map((id) => {
      const value = rawWeights[id];
      const valid = typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_WEIGHT;
      return [id, valid ? value : DEFAULT_SETTINGS.weights[id]];
    }),
  ) as Record<ModeId, number>;

  return {
    gameMode: oneOf(GAME_MODES, input.gameMode, DEFAULT_SETTINGS.gameMode),
    sprintSeconds: onScale(input.sprintSeconds, SPRINT_MIN, SPRINT_MAX, SPRINT_STEP)
      ? input.sprintSeconds
      : DEFAULT_SETTINGS.sprintSeconds,
    sprintLives: onScale(input.sprintLives, 1, MAX_LIVES, 1) ? input.sprintLives : DEFAULT_SETTINGS.sprintLives,
    modes,
    // Older settings stored 'uniform' or 'weighted'; both are random order now.
    order: input.order === 'uniform' || input.order === 'weighted' ? 'random' : oneOf(ORDERS, input.order, DEFAULT_SETTINGS.order),
    customOdds: input.order === 'weighted' || (typeof input.customOdds === 'boolean' ? input.customOdds : false),
    weights,
    count: validCount(input.count) ? input.count : DEFAULT_SETTINGS.count,
    // Older settings stored an unlimited session as count: 'infinite'.
    unlimited: input.count === 'infinite' || (typeof input.unlimited === 'boolean' ? input.unlimited : false),
    input: sanitizeInputSettings(input.input),
    naming: oneOf(NAMINGS, input.naming, DEFAULT_SETTINGS.naming),
    accidentals: oneOf(ACCIDENTALS, input.accidentals, DEFAULT_SETTINGS.accidentals),
    modeOptions: sanitizeModeOptions(input.modeOptions),
    amoled: typeof input.amoled === 'boolean' ? input.amoled : DEFAULT_SETTINGS.amoled,
  };
}

/**
 * True when every selected question type has the same odds (above zero), which picks types
 * exactly like having no custom odds. False with nothing selected, since there's nothing to compare.
 */
export function oddsAreEqual(settings: Settings): boolean {
  const weights = settings.modes.map((id) => settings.weights[id]);
  return weights.length > 0 && weights[0]! > 0 && weights.every((weight) => weight === weights[0]);
}

/** Why a session can't start with these settings, or null if it can. */
export function startProblem(settings: Settings): string | null {
  if (settings.modes.length === 0) return 'Pick at least one question type.';
  if (settings.gameMode === 'sprint' && settings.sprintSeconds === 0) return 'Pick a time limit of at least 30 seconds.';
  if (settings.gameMode === 'classic' && !settings.unlimited && settings.count === 0) return 'Pick at least 5 questions, or turn on Unlimited.';
  if (settings.order === 'random' && settings.customOdds && settings.modes.every((id) => settings.weights[id] === 0)) {
    return 'Give at least one question type odds above zero.';
  }
  return null;
}

export function loadSettings(): Settings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return sanitizeSettings(JSON.parse(stored));
  } catch {
    // Storage can be unavailable or hold bad data; fall back to defaults.
  }
  return sanitizeSettings(DEFAULT_SETTINGS);
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Settings simply won't persist.
  }
}

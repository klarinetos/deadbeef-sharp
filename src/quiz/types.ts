import type { IntervalId, SimpleIntervalId } from '../theory/intervals';
import type { MinorForm } from '../theory/keys';
import type { AccidentalSet, Naming } from '../theory/notes';

export type ModeId =
  | 'findNote'
  | 'nameInterval'
  | 'notesToTones'
  | 'intervalToTones'
  | 'tonesToInterval'
  | 'intervalAddition'
  | 'intervalSubtraction'
  | 'degreeToChord';

/** How the next question type is chosen: in turn, or at random. */
export type Order = 'roundRobin' | 'random';

/** 'both' picks letters or solfège at random for each question. */
export type NamingSetting = Naming | 'both';

/** 'random' makes each question use only sharps or only flats, chosen at random. */
export type AccidentalSetting = AccidentalSet | 'random';

/** Options for question types that ask about specific intervals. */
export interface IntervalOptions {
  intervals: SimpleIntervalId[];
}

/** How far up tone questions can reach. The octave itself is never asked. */
export type ToneRange = 'octave' | 'thirteenth' | 'twoOctaves';

/** Which interval numbers tone questions use: odd means 3rds, 5ths, 7ths and so on. */
export type NumberFilter = 'all' | 'odd' | 'even';

/** Options for question types answered in tones. */
export interface ToneOptions {
  range: ToneRange;
  numbers: NumberFilter;
}

/** How far up interval addition and subtraction can reach. */
export type ArithmeticRange = 'octave' | 'twoOctaves';

/** Options for interval addition and subtraction questions. */
export interface ArithmeticOptions {
  /** How far up both intervals and the result can reach. Unisons and octaves are never results. */
  range: ArithmeticRange;
}

export type KeySetting = 'major' | 'minor' | 'both';

/** Options for questions about the chords on each scale degree. */
export interface ChordOptions {
  keys: KeySetting;
  minorForm: MinorForm;
  /** Also ask for the quality of the 7th above the root. */
  sevenths: boolean;
  /** Scale degrees to ask about, 1 (tonic) to 7. */
  degrees: number[];
}

export interface ModeOptions {
  findNote: IntervalOptions;
  nameInterval: IntervalOptions;
  notesToTones: ToneOptions;
  intervalToTones: ToneOptions;
  tonesToInterval: ToneOptions;
  intervalAddition: ArithmeticOptions;
  intervalSubtraction: ArithmeticOptions;
  degreeToChord: ChordOptions;
}

/** How an answer is entered: tapped from a list of buttons, or built with a counter. */
export type InputStyle = 'buttons' | 'counter';

export interface InputSettings {
  intervals: InputStyle;
  tones: InputStyle;
  /** With the interval counter, sometimes ask for an augmented or diminished respelling. */
  challenge: boolean;
  /** How often, in percent, a question becomes a respelling challenge when challenge is on. */
  challengeChance: number;
  /** Mirror the answer area: Check on the left, counter toggles on the left, octave button on the right. */
  leftHanded: boolean;
}

/** Classic: a set number of questions, timed. Sprint: as many as you can before time runs out. */
export type GameMode = 'classic' | 'sprint';


export interface Settings {
  gameMode: GameMode;
  /** A sprint's time limit: a multiple of SPRINT_STEP from SPRINT_MIN to SPRINT_MAX seconds. */
  sprintSeconds: number;
  /** A sprint's lives, 1 to 5: each wrong answer loses one, and the round ends with none left. */
  sprintLives: number;
  modes: ModeId[];
  order: Order;
  /** With random order, pick types using the weights below instead of equally. */
  customOdds: boolean;
  /** Relative odds for each question type, used when customOdds is on. */
  weights: Record<ModeId, number>;
  /** Questions per session: a multiple of COUNT_STEP from COUNT_MIN to COUNT_MAX. Ignored when unlimited. */
  count: number;
  /** Keep asking until the user presses End. */
  unlimited: boolean;
  input: InputSettings;
  naming: NamingSetting;
  accidentals: AccidentalSetting;
  modeOptions: ModeOptions;
  /** Pitch-black background, for OLED screens. */
  amoled: boolean;
}

/** Returns a number in [0, 1), like Math.random. */
export type Rng = () => number;

/** How a part's buttons are laid out: a note grid, interval buttons, tone counts, or a plain list. */
export type ChoiceLayout = 'note' | 'interval' | 'tones' | 'list';

export interface Choice {
  key: string;
  label: string;
  detail?: string;
  /** How the answer reads on its own, for feedback and results. Defaults to label. */
  longLabel?: string;
  /** Grid placement for note buttons: one column per letter, one row per accidental. */
  row?: number;
  column?: number;
}

interface PartBase {
  id: string;
  /** Shown above the part when a question has more than one part. */
  label: string;
  answerKey: string;
}

/** Answered by tapping one of a set of buttons, such as a note or a chord quality. */
export interface ChoicePart extends PartBase {
  kind: 'choice';
  layout: ChoiceLayout;
  choices: Choice[];
}

/**
 * Answered by counting up whole tones and optionally adding a half. The key is
 * the number of semitones, such as "7" for 3½ tones.
 */
export interface TonesPart extends PartBase {
  kind: 'tones';
  /** The answer can be more than an octave, so the counter gets a ±6 octave button. */
  wide?: boolean;
}

/**
 * A respelling challenge: answer with an augmented or diminished interval of
 * the right size, such as A3 for a P4.
 */
export interface Challenge {
  /** The quality the input starts on. Switching away from it only scores if it can't work. */
  preset: 'A' | 'd';
  /** Answers that don't count as respellings, such as the plain answer itself. */
  excluded: string[];
  /** Semitones the respelling has to span. */
  semitones: number;
}

/**
 * Answered by choosing an interval number and, optionally, altering its
 * quality. The key is the quality and number, such as "m3" or "A4"; a key
 * with no quality letter, such as "5", means major or perfect.
 */
export interface IntervalPart extends PartBase {
  kind: 'interval';
  /** Accept any interval of the right size, such as d5 when the answer is A4. */
  acceptSameSize?: boolean;
  challenge?: Challenge;
  /** The answer can be more than an octave, so the counter gets a ±7 octave button. */
  wide?: boolean;
  /** The right answers by name, such as "Augmented 4th or Diminished 5th", to show over a wrong one. */
  answerNames: string;
}

/**
 * One thing the answer has to say, such as a chord's root. Most questions
 * have a single part; chord questions have one each for root, quality, and 7th.
 */
export type AnswerPart = ChoicePart | TonesPart | IntervalPart;

export interface Question {
  modeId: ModeId;
  /** The interval asked about, for interval and tone questions. */
  intervalId?: IntervalId;
  /** Identifies the question so the same one isn't asked twice in a row. */
  signature: string;
  title: string;
  prompt: string;
  hint: string;
  /** The question as a single line, for the results screen. */
  text: string;
  parts: AnswerPart[];
  answerLabel: string;
  /** A short notice shown with the question, such as the rules of a respelling challenge. */
  badge?: string;
  /** A small reminder shown under the question. */
  tip?: string;
}

/**
 * correct: scores a point. noPoint: a valid answer that doesn't score, such as a
 * respelling challenge answered after switching quality when there was no need to.
 */
export type Grade = 'correct' | 'noPoint' | 'wrong';

export interface AnswerRecord {
  modeId: ModeId;
  text: string;
  given: string;
  answer: string;
  correct: boolean;
  /** Set when the answer was right but scored no point. */
  noPoint?: boolean;
}

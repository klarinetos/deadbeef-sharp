import {
  ALTERED_LABELS,
  MAX_INTERVAL_NUMBER,
  MAX_WHOLE_TONES,
  alteredQuality,
  counterKey,
  intervalNames,
  parseChallengeKey,
  parseCounterKey,
} from '../quiz/answers';
import { numberName } from '../theory/intervals';

/**
 * The interval number on the counter. The name above it already says "Unison", "Octave" or
 * "Double octave", so those are just 1, 8 and 15.
 */
function counterNumber(number: number): string {
  return [1, 8, 15].includes(number) ? String(number) : numberName(number);
}

interface CounterProps {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  disabled: boolean;
  onChange: (value: number) => void;
}

/** A value with up and down arrows, used instead of a button per possible answer. */
function Counter({ label, value, min, max, display, disabled, onChange }: CounterProps) {
  return (
    <div className="counter" role="group" aria-label={label}>
      <button
        type="button"
        className="counter-arrow"
        aria-label={`More ${label.toLowerCase()}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        ▲
      </button>
      <output className="counter-value" aria-live="polite">
        {display}
      </output>
      <button
        type="button"
        className="counter-arrow"
        aria-label={`Fewer ${label.toLowerCase()}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        ▼
      </button>
    </div>
  );
}

interface InputProps {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  /** The answer can be more than an octave: show a button that jumps up or down an octave. */
  wide?: boolean;
  /** After a wrong answer: the right answer, written over the struck-through one. */
  correction?: string;
}

interface OctaveButtonProps {
  /** How far an octave moves the counter: 6 whole tones, or 7 interval numbers. */
  step: number;
  /** True once the counter is at an octave or more, so the button jumps back down. */
  down: boolean;
  disabled: boolean;
  onJump: (delta: number) => void;
}

/** +6 or +7 below an octave, −6 or −7 from an octave up. */
function OctaveButton({ step, down, disabled, onJump }: OctaveButtonProps) {
  return (
    <button
      type="button"
      className={`toggle octave-button ${down ? 'is-down' : 'is-up'}`}
      aria-label={down ? 'Down an octave' : 'Up an octave'}
      disabled={disabled}
      onClick={() => onJump(down ? -step : step)}
    >
      {down ? `−${step}` : `+${step}`}
    </button>
  );
}

/** Whole tones on a counter, plus a toggle for an extra half tone. The value is semitones. */
export function TonesInput({ value, disabled, onChange, wide }: InputProps) {
  const semitones = Number(value);
  const whole = Math.floor(semitones / 2);
  const half = semitones % 2 === 1;
  const setWhole = (next: number) => onChange(String(next * 2 + (half ? 1 : 0)));

  return (
    <div className="answer-input">
      <div className="answer-input-controls">
        <Counter
          label="Whole tones"
          value={whole}
          min={0}
          max={MAX_WHOLE_TONES}
          display={String(whole)}
          disabled={disabled}
          onChange={setWhole}
        />
        <div className="toggle-group">
          <button
            type="button"
            className="toggle"
            aria-pressed={half}
            disabled={disabled}
            onClick={() => onChange(String(whole * 2 + (half ? 0 : 1)))}
          >
            +½
          </button>
          {wide && (
            <OctaveButton step={6} down={whole >= 6} disabled={disabled} onJump={(delta) => setWhole(whole + delta)} />
          )}
        </div>
      </div>
      <p className="answer-input-caption">Whole tones, plus a half if needed.</p>
    </div>
  );
}

/**
 * An interval number on a counter, plus its quality beside it: a maj / min pair for 2nds,
 * 3rds, 6ths, and 7ths (maj chosen to start), and one toggle for 4ths (aug) and 5ths (dim),
 * which are perfect when it's off. Unisons and octaves have no quality to choose.
 */
export function IntervalInput({ value, disabled, onChange, wide, correction }: InputProps) {
  const { altered, number } = parseCounterKey(value);
  const quality = alteredQuality(number);
  // The choice carries over only to numbers with the same kind of alteration: min stays min
  // from a 3rd to a 6th, but a minor 3rd doesn't turn into an augmented 4th.
  const setNumber = (next: number) => onChange(counterKey(altered && alteredQuality(next) === quality, next));

  return (
    <div className="answer-input">
      <IntervalReadout value={value} correction={correction} />
      <div className="answer-input-controls">
        <Counter
          label="Interval number"
          value={number}
          min={1}
          max={MAX_INTERVAL_NUMBER}
          display={counterNumber(number)}
          disabled={disabled}
          onChange={setNumber}
        />
        <div className="toggle-group">
          {quality === 'm' ? (
            // Major or minor: two buttons, so it's clear that leaving min off means major.
            <div className="quality-pair" role="radiogroup" aria-label="Quality">
              {[false, true].map((minor) => (
                <button
                  key={String(minor)}
                  type="button"
                  role="radio"
                  className="toggle"
                  aria-checked={altered === minor}
                  disabled={disabled}
                  onClick={() => onChange(counterKey(minor, number))}
                >
                  {minor ? 'min' : 'maj'}
                </button>
              ))}
            </div>
          ) : quality ? (
            <button
              type="button"
              className="toggle"
              aria-pressed={altered}
              disabled={disabled}
              onClick={() => onChange(counterKey(!altered, number))}
            >
              {ALTERED_LABELS[quality]}
            </button>
          ) : (
            <span className="toggle toggle-placeholder" aria-hidden="true" />
          )}
          {wide && (
            <OctaveButton
              step={7}
              down={number >= 8}
              disabled={disabled}
              onJump={(delta) => setNumber(number + delta)}
            />
          )}
        </div>
      </div>
      <p className="answer-input-caption">4ths and 5ths are perfect unless aug or dim is on.</p>
    </div>
  );
}

const QUALITY_NAMES = { A: 'Augmented', d: 'Diminished' } as const;

interface ChallengeInputProps extends InputProps {
  /** The quality the question starts on. */
  preset: 'A' | 'd';
}

/**
 * A respelling challenge: an interval number on a counter, and the required
 * quality with a switch button. After switching, the preset quality is shown
 * crossed out next to the new one.
 */
export function ChallengeInput({ value, disabled, preset, onChange, wide, correction }: ChallengeInputProps) {
  const { quality, number } = parseChallengeKey(value);
  const switched = quality !== preset;
  const other = preset === 'A' ? 'd' : 'A';

  return (
    <div className="answer-input">
      <IntervalReadout value={value} correction={correction} />
      <div className="answer-input-controls">
        <Counter
          label="Interval number"
          value={number}
          min={1}
          max={MAX_INTERVAL_NUMBER}
          display={counterNumber(number)}
          disabled={disabled}
          onChange={(next) => onChange(`${quality}${next}`)}
        />
        <div className="challenge-quality">
          <p className="challenge-quality-text" aria-live="polite">
            <span className={switched ? 'struck' : undefined}>{QUALITY_NAMES[preset]}</span>
            {switched && <span className="challenge-quality-new">{QUALITY_NAMES[other]}</span>}
          </p>
          <button
            type="button"
            className="switch-button"
            aria-label={
              switched
                ? `Switch back to ${QUALITY_NAMES[preset].toLowerCase()}`
                : `Switch to ${QUALITY_NAMES[other].toLowerCase()}`
            }
            aria-pressed={switched}
            disabled={disabled}
            onClick={() => onChange(`${switched ? preset : other}${number}`)}
          >
            <SwitchIcon />
          </button>
          {wide && (
            <OctaveButton
              step={7}
              down={number >= 8}
              disabled={disabled}
              onJump={(delta) => onChange(`${quality}${number + delta}`)}
            />
          )}
        </div>
      </div>
      <p className="answer-input-caption">
        Switch only if there's no {QUALITY_NAMES[preset].toLowerCase()} way to spell it.
      </p>
    </div>
  );
}

/**
 * The proper name of the interval being built, such as "Perfect 5th", so the user
 * learns the right names while answering. A 5th is never "major".
 */
function IntervalReadout({ value, correction }: { value: string; correction?: string }) {
  const names = intervalNames(value);
  if (!names) return null;
  return (
    <p className={`interval-readout ${correction ? 'is-corrected' : ''}`} aria-live="polite">
      {/* Written above the struck-through answer, in the box's top padding, so nothing moves. */}
      {correction && <span className="interval-readout-correction">{correction}</span>}
      <span className="interval-readout-given">
        <span className="interval-readout-name">{names.name}</span>
        {!names.valid && <span className="interval-readout-note">not an interval</span>}
      </span>
    </p>
  );
}

/** Two arrows chasing each other around a circle. */
function SwitchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

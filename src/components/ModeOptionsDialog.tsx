import { SIMPLE_INTERVALS } from '../theory/intervals';
import { DEGREES, type MinorForm } from '../theory/keys';
import {
  DEGREE_LABELS,
  NUMBER_LABELS,
  NUMBER_FILTERS,
  RANGE_LABELS,
  TONE_RANGES,
  isArithmeticMode,
  isIntervalMode,
  pluralOrdinal,
  toneIntervals,
} from '../quiz/modeOptions';
import { modeTitle } from '../quiz/modes';
import type {
  ArithmeticOptions,
  ChordOptions,
  IntervalOptions,
  KeySetting,
  ModeId,
  ModeOptions,
  NumberFilter,
  ToneOptions,
  ToneRange,
} from '../quiz/types';
import { Dialog } from './Dialog';
import { OptionGroup, type Option } from './OptionGroup';
import { Switch } from './Switch';

const RANGE_DESCRIPTIONS: Record<ToneRange, string> = {
  octave: '2nds up to 7ths.',
  thirteenth: '2nds up to 13ths, skipping the octave. Notes get octave numbers, such as C4 → E5.',
  twoOctaves: '2nds up to 14ths, skipping the octave. Notes get octave numbers, such as C4 → E5.',
};

const RANGE_OPTIONS: Option<ToneRange>[] = TONE_RANGES.map((value) => ({
  value,
  label: RANGE_LABELS[value],
  description: RANGE_DESCRIPTIONS[value],
}));

const NUMBER_OPTIONS: Option<NumberFilter>[] = NUMBER_FILTERS.map((value) => ({ value, label: NUMBER_LABELS[value] }));

interface ModeOptionsDialogProps {
  modeId: ModeId;
  options: ModeOptions;
  onChange: (options: ModeOptions) => void;
  onClose: () => void;
}

export function ModeOptionsDialog({ modeId, options, onChange, onClose }: ModeOptionsDialogProps) {
  return (
    <Dialog title={`${modeTitle(modeId)} options`} onClose={onClose}>
        {isIntervalMode(modeId) ? (
          <IntervalPicker value={options[modeId]} onChange={(value) => onChange({ ...options, [modeId]: value })} />
        ) : modeId === 'degreeToChord' ? (
          <ChordOptionsPicker
            value={options.degreeToChord}
            onChange={(value) => onChange({ ...options, degreeToChord: value })}
          />
        ) : isArithmeticMode(modeId) ? (
          <ArithmeticOptionsPicker
            value={options[modeId]}
            onChange={(value) => onChange({ ...options, [modeId]: value })}
          />
        ) : (
          <ToneOptionsPicker
            value={options[modeId]}
            onChange={(value) => onChange({ ...options, [modeId]: value })}
          />
        )}
    </Dialog>
  );
}

function ArithmeticOptionsPicker({
  value,
  onChange,
}: {
  value: ArithmeticOptions;
  onChange: (value: ArithmeticOptions) => void;
}) {
  const wide = value.range === 'twoOctaves';
  return (
    <Switch
      label="Go past the octave"
      description={
        wide
          ? 'Intervals up to 14ths, skipping the octave, such as P12 − M3. Both intervals and the answer stay within two octaves.'
          : 'Intervals from 2nds up to 7ths, such as M3 + m3. Both intervals and the answer stay within an octave.'
      }
      checked={wide}
      onChange={(on) => onChange({ ...value, range: on ? 'twoOctaves' : 'octave' })}
    />
  );
}

function IntervalPicker({ value, onChange }: { value: IntervalOptions; onChange: (value: IntervalOptions) => void }) {
  const selected = new Set(value.intervals);
  const allIds = SIMPLE_INTERVALS.map((interval) => interval.id);

  function toggle(id: (typeof allIds)[number]) {
    if (selected.has(id) && selected.size === 1) return;
    onChange({ intervals: allIds.filter((other) => (other === id ? !selected.has(id) : selected.has(other))) });
  }

  return (
    <section className="setting">
      <div className="setting-head">
        <h3 className="setting-label">Intervals</h3>
        <button
          type="button"
          className="link-button"
          disabled={selected.size === allIds.length}
          onClick={() => onChange({ intervals: allIds })}
        >
          Select all
        </button>
      </div>
      <div className="checkbox-grid">
        {SIMPLE_INTERVALS.map((interval) => (
          <label className="checkbox" key={interval.id}>
            <input type="checkbox" checked={selected.has(interval.id)} onChange={() => toggle(interval.id)} />
            <span className="checkbox-id">{interval.id}</span>
            <span className="checkbox-name">{interval.name}</span>
          </label>
        ))}
      </div>
      <p className="setting-help">Pick at least one.</p>
    </section>
  );
}

const KEY_OPTIONS: Option<KeySetting>[] = [
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
  { value: 'both', label: 'Both' },
];

const MINOR_FORM_OPTIONS: Option<MinorForm>[] = [
  {
    value: 'harmonic',
    label: 'Harmonic minor',
    description: 'Raised 7th: the dominant is major and the 7th degree is the leading tone.',
  },
  {
    value: 'natural',
    label: 'Natural minor',
    description: 'No raised 7th: the dominant is minor and the 7th degree is the subtonic.',
  },
];

function ChordOptionsPicker({ value, onChange }: { value: ChordOptions; onChange: (value: ChordOptions) => void }) {
  const selected = new Set(value.degrees);

  function toggle(degree: number) {
    if (selected.has(degree) && selected.size === 1) return;
    onChange({ ...value, degrees: DEGREES.filter((other) => (other === degree ? !selected.has(degree) : selected.has(other))) });
  }

  return (
    <>
      <OptionGroup label="Keys" options={KEY_OPTIONS} value={value.keys} onChange={(keys) => onChange({ ...value, keys })} />
      {value.keys !== 'major' && (
        <OptionGroup
          label="Minor scale"
          options={MINOR_FORM_OPTIONS}
          value={value.minorForm}
          onChange={(minorForm) => onChange({ ...value, minorForm })}
        />
      )}
      <Switch
        label="Include 7ths"
        description={
          value.sevenths
            ? 'Seventh chords: also answer with the quality of the 7th (major, minor, or diminished).'
            : 'Triads: answer with the root and quality.'
        }
        checked={value.sevenths}
        onChange={(sevenths) => onChange({ ...value, sevenths })}
      />
      <section className="setting">
        <div className="setting-head">
          <h3 className="setting-label">Degrees</h3>
          <button
            type="button"
            className="link-button"
            disabled={selected.size === DEGREES.length}
            onClick={() => onChange({ ...value, degrees: [...DEGREES] })}
          >
            Select all
          </button>
        </div>
        <div className="checkbox-grid">
          {DEGREES.map((degree) => (
            <label className="checkbox" key={degree}>
              <input type="checkbox" checked={selected.has(degree)} onChange={() => toggle(degree)} />
              <span className="checkbox-id">{degree}</span>
              <span className="checkbox-name">{DEGREE_LABELS[degree]}</span>
            </label>
          ))}
        </div>
      </section>
    </>
  );
}

function ToneOptionsPicker({ value, onChange }: { value: ToneOptions; onChange: (value: ToneOptions) => void }) {
  const numbers = [...new Set(toneIntervals(value).map((interval) => interval.number))];

  return (
    <>
      <OptionGroup
        label="Range"
        options={RANGE_OPTIONS}
        value={value.range}
        onChange={(range) => onChange({ ...value, range })}
      />
      <OptionGroup
        label="Interval numbers"
        options={NUMBER_OPTIONS}
        value={value.numbers}
        onChange={(numbersFilter) => onChange({ ...value, numbers: numbersFilter })}
      />
      <p className="setting-help">Includes {numbers.map(pluralOrdinal).join(', ')}.</p>
    </>
  );
}

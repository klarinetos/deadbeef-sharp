import { useState } from 'react';
import type { AccidentalSetting, InputStyle, NamingSetting, Settings } from '../quiz/types';
import { ChallengeOptionsDialog } from './ChallengeOptionsDialog';
import { GearIcon } from './ModeCard';
import { OptionGroup, type Option } from './OptionGroup';
import { Switch } from './Switch';

const TONE_INPUT_OPTIONS: Option<InputStyle>[] = [
  { value: 'buttons', label: 'Buttons', description: 'Tap the answer from a list: ½, 1, 1½, and so on.' },
  { value: 'counter', label: 'Counter', description: 'Count whole tones up or down, and tap +½ to add a half.' },
];

function intervalInputOptions(challenge: boolean): Option<InputStyle>[] {
  return [
    { value: 'buttons', label: 'Buttons', description: 'Tap the answer from a list: m2, M2, m3, and so on.' },
    {
      value: 'counter',
      label: 'Counter',
      description: challenge
        ? 'Count the interval number up or down and use the toggle. Challenging: some questions ask for an augmented or diminished respelling.'
        : 'Count the interval number up or down. The toggle makes it minor (2nds, 3rds, 6ths, 7ths), augmented (4ths), or diminished (5ths).',
    },
  ];
}

const NAMING_OPTIONS: Option<NamingSetting>[] = [
  { value: 'letters', label: 'C D E', description: 'Letter names: C D E F G A B.' },
  { value: 'solfege', label: 'Do Re Mi', description: 'Solfège: Do Re Mi Fa Sol La Si.' },
  { value: 'both', label: 'Random', description: 'Each question uses letters or solfège, chosen at random.' },
];

const ACCIDENTAL_OPTIONS: Option<AccidentalSetting>[] = [
  { value: 'sharps', label: 'Sharps ♯', description: 'Only naturals and sharps, such as C♯ and F♯.' },
  { value: 'flats', label: 'Flats ♭', description: 'Only naturals and flats, such as B♭ and E♭.' },
  { value: 'both', label: 'Both', description: 'Sharps and flats can appear in the same question.' },
  {
    value: 'random',
    label: 'Random',
    description: 'Each question uses only sharps or only flats, chosen at random.',
  },
];

interface OptionsScreenProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onBack: () => void;
}

/** The Settings page: how answers are entered, and how notes are written. */
export function OptionsScreen({ settings, onChange, onBack }: OptionsScreenProps) {
  const [challengeOptionsOpen, setChallengeOptionsOpen] = useState(false);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value });
  }

  return (
    <div className="settings">
      <h1 className="page-title">Settings</h1>

      <div className="setting-group">
        <h2 className="setting-group-title">Input</h2>
        <OptionGroup
          label="Interval answers"
          options={intervalInputOptions(settings.input.challenge)}
          value={settings.input.intervals}
          onChange={(v) => update('input', { ...settings.input, intervals: v })}
          trailing={
            settings.input.intervals === 'counter' && (
              <button
                type="button"
                className="icon-button"
                aria-label="Interval counter options"
                title="Counter options"
                onClick={() => setChallengeOptionsOpen(true)}
              >
                <GearIcon />
                {settings.input.challenge && <span className="icon-button-badge">Challenging</span>}
              </button>
            )
          }
        />
        <OptionGroup
          label="Tone answers"
          options={TONE_INPUT_OPTIONS}
          value={settings.input.tones}
          onChange={(v) => update('input', { ...settings.input, tones: v })}
        />
        <Switch
          label="Left-handed"
          description={
            settings.input.leftHanded
              ? 'Check and the counter toggles are on the left, the octave button on the right.'
              : 'Check and the counter toggles are on the right, the octave button on the left.'
          }
          checked={settings.input.leftHanded}
          onChange={(leftHanded) => update('input', { ...settings.input, leftHanded })}
        />
      </div>

      {challengeOptionsOpen && (
        <ChallengeOptionsDialog
          input={settings.input}
          onChange={(input) => update('input', input)}
          onClose={() => setChallengeOptionsOpen(false)}
        />
      )}

      <OptionGroup
        label="Note names"
        options={NAMING_OPTIONS}
        value={settings.naming}
        onChange={(v) => update('naming', v)}
      />
      <OptionGroup
        label="Accidentals"
        options={ACCIDENTAL_OPTIONS}
        value={settings.accidentals}
        onChange={(v) => update('accidentals', v)}
      />

      <section className="setting">
        <h2 className="setting-label">Display</h2>
        <Switch
          label="AMOLED black"
          description="A pitch-black background. Saves battery on OLED screens."
          checked={settings.amoled}
          onChange={(amoled) => update('amoled', amoled)}
        />
      </section>

      <button type="button" className="page-link" onClick={onBack}>
        <span aria-hidden="true">←</span>
        <span className="page-link-text">Back</span>
      </button>
    </div>
  );
}

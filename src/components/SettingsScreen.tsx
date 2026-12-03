import { useState } from 'react';
import { modeSummary } from '../quiz/modeOptions';
import { MODES, MODE_IDS } from '../quiz/modes';
import {
  COUNT_MAX,
  COUNT_MIN,
  MAX_LIVES,
  SPRINT_MAX,
  SPRINT_MIN,
  startProblem,
  stepCount,
  stepSprint,
} from '../quiz/settings';
import { formatClock } from '../quiz/timer';
import type { GameMode, ModeId, Order, Settings } from '../quiz/types';
import { AppHeader } from './AppHeader';
import { MenuPager } from './MenuPager';
import { GearIcon, ModeCard } from './ModeCard';
import { ModeOptionsDialog } from './ModeOptionsDialog';
import { OptionsScreen } from './OptionsScreen';
import { OptionGroup, type Option } from './OptionGroup';
import { OrderOptionsDialog } from './OrderOptionsDialog';
import { PixelHeart } from './PixelHeart';
import { Switch } from './Switch';

function orderOptions(customOdds: boolean): Option<Order>[] {
  return [
    {
      value: 'roundRobin',
      label: 'Round robin',
      description: 'Cycle through the selected types in order.',
    },
    {
      value: 'random',
      label: 'Random',
      description: customOdds
        ? 'Pick a type at random each time, using your custom odds.'
        : 'Pick a type at random each time.',
    },
  ];
}

const GAME_MODE_OPTIONS: Option<GameMode>[] = [
  {
    value: 'classic',
    label: 'Classic',
    description: 'A set number of questions, against the clock.',
  },
  {
    value: 'sprint',
    label: 'Sprint',
    description: 'Answer as many as you can before time runs out.',
  },
];

interface StepperProps {
  labelledBy: string;
  value: number;
  display: string;
  /** The step sizes, smallest first: buttons for each go on both sides, the biggest outermost. */
  steps: readonly number[];
  min: number;
  max: number;
  /** The new value after a step, already kept within min and max. */
  step: (value: number, delta: number) => number;
  /** Button text, such as "+5" or "+30 s". */
  stepLabel: (delta: number) => string;
  /** What a button does, for screen readers, such as "Add 5 questions". */
  stepDescription: (delta: number) => string;
  onChange: (value: number) => void;
}

/** A value in a box with −/+ buttons around it, such as −10 −5 [20] +5 +10. */
function Stepper({
  labelledBy,
  value,
  display,
  steps,
  min,
  max,
  step,
  stepLabel,
  stepDescription,
  onChange,
}: StepperProps) {
  const deltas = [...steps.map((size) => -size).reverse(), ...steps];
  const button = (delta: number) => (
    <button
      key={delta}
      type="button"
      className="segment count-step"
      aria-label={stepDescription(delta)}
      disabled={delta > 0 ? value >= max : value <= min}
      onClick={() => onChange(step(value, delta))}
    >
      {stepLabel(delta)}
    </button>
  );
  return (
    <div className="count-stepper" role="group" aria-labelledby={labelledBy}>
      {deltas.filter((delta) => delta < 0).map(button)}
      <output className="count-value" aria-live="polite">
        {display}
      </output>
      {deltas.filter((delta) => delta > 0).map(button)}
    </div>
  );
}

const signed = (delta: number, text: string) => `${delta > 0 ? '+' : '−'}${text}`;

interface SettingsScreenProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onStart: () => void;
}

export function SettingsScreen({ settings, onChange, onStart }: SettingsScreenProps) {
  const problem = startProblem(settings);
  const [optionsFor, setOptionsFor] = useState<ModeId | null>(null);
  const [orderOptionsOpen, setOrderOptionsOpen] = useState(false);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value });
  }

  function toggleMode(id: ModeId) {
    const selected = settings.modes.includes(id);
    const modes = selected
      ? settings.modes.filter((mode) => mode !== id)
      : MODE_IDS.filter((mode) => mode === id || settings.modes.includes(mode));
    update('modes', modes);
  }

  const playPage = (goTo: (pageId: string) => void) => (
    <div className="settings">
      <AppHeader logo />
      <section className="setting">
        <h2 className="setting-label">Question types</h2>
        <div className="mode-grid">
          {MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              mode={mode}
              selected={settings.modes.includes(mode.id)}
              summary={modeSummary(mode.id, settings.modeOptions)}
              onToggle={() => toggleMode(mode.id)}
              onOpenOptions={() => setOptionsFor(mode.id)}
            />
          ))}
        </div>
        <p className="setting-help">Pick one or more. Use the gear to choose what each type asks about.</p>
      </section>

      {optionsFor && (
        <ModeOptionsDialog
          modeId={optionsFor}
          options={settings.modeOptions}
          onChange={(modeOptions) => update('modeOptions', modeOptions)}
          onClose={() => setOptionsFor(null)}
        />
      )}

      <OptionGroup
        label="Order"
        options={orderOptions(settings.customOdds)}
        value={settings.order}
        onChange={(v) => update('order', v)}
        trailing={
          settings.order === 'random' && (
            <button
              type="button"
              className="icon-button"
              aria-label="Random order options"
              title="Random order options"
              onClick={() => setOrderOptionsOpen(true)}
            >
              <GearIcon />
              {settings.customOdds && <span className="icon-button-badge">Custom odds</span>}
            </button>
          )
        }
      />

      {orderOptionsOpen && (
        <OrderOptionsDialog settings={settings} onChange={onChange} onClose={() => setOrderOptionsOpen(false)} />
      )}

      <OptionGroup
        label="Game mode"
        options={GAME_MODE_OPTIONS}
        value={settings.gameMode}
        onChange={(v) => update('gameMode', v)}
      />

      {settings.gameMode === 'sprint' && (
        <section className="setting">
          <h2 className="setting-label" id="time-label">
            Time limit
          </h2>
          <Stepper
            labelledBy="time-label"
            value={settings.sprintSeconds}
            display={formatClock(settings.sprintSeconds * 1000)}
            steps={[30, 60]}
            min={SPRINT_MIN}
            max={SPRINT_MAX}
            step={stepSprint}
            stepLabel={(delta) => signed(delta, Math.abs(delta) === 60 ? '1 min' : `${Math.abs(delta)} s`)}
            stepDescription={(delta) =>
              `${delta > 0 ? 'Add' : 'Take off'} ${Math.abs(delta) === 60 ? 'a minute' : `${Math.abs(delta)} seconds`}`
            }
            onChange={(seconds) => update('sprintSeconds', seconds)}
          />
        </section>
      )}

      {settings.gameMode === 'sprint' && (
        <section className="setting">
          <h2 className="setting-label" id="lives-label">
            Lives
          </h2>
          <div className="lives-picker" role="radiogroup" aria-labelledby="lives-label">
            {Array.from({ length: MAX_LIVES }, (_, i) => i + 1).map((lives) => (
              <button
                key={lives}
                type="button"
                role="radio"
                aria-checked={settings.sprintLives === lives}
                aria-label={lives === 1 ? '1 life' : `${lives} lives`}
                className="lives-button"
                onClick={() => update('sprintLives', lives)}
              >
                <PixelHeart className={`heart ${lives <= settings.sprintLives ? '' : 'is-empty'}`} />
              </button>
            ))}
          </div>
          <p className="setting-help">
            Each wrong answer costs a life.{' '}
            {settings.sprintLives === 1
              ? 'One mistake and the sprint is over.'
              : `Lose ${settings.sprintLives === 2 ? 'both' : `all ${settings.sprintLives}`} and the sprint is over.`}
          </p>
        </section>
      )}

      {settings.gameMode === 'classic' && (
        <section className="setting">
          <h2 className="setting-label" id="count-label">
            Number of questions
          </h2>
          <Switch
            label="Unlimited"
            description={
              settings.unlimited ? 'Keep going until you press End.' : 'Stop after a set number of questions.'
            }
            checked={settings.unlimited}
            onChange={(unlimited) => update('unlimited', unlimited)}
          />
          {!settings.unlimited && (
            <Stepper
              labelledBy="count-label"
              value={settings.count}
              display={String(settings.count)}
              steps={[5, 10]}
              min={COUNT_MIN}
              max={COUNT_MAX}
              step={stepCount}
              stepLabel={(delta) => signed(delta, String(Math.abs(delta)))}
              stepDescription={(delta) => `${delta > 0 ? 'Add' : 'Remove'} ${Math.abs(delta)} questions`}
              onChange={(count) => update('count', count)}
            />
          )}
        </section>
      )}

      <button type="button" className="page-link" onClick={() => goTo('settings')}>
        <GearIcon />
        <span className="page-link-text">Settings</span>
        <span aria-hidden="true">→</span>
      </button>

      {/* Inside the page, so it slides away with it; pinned to the bottom of the page's scroll. */}
      <div className="start">
        {problem && <p className="start-problem">{problem}</p>}
        <button type="button" className="start-button" disabled={problem !== null} onClick={onStart}>
          <svg className="start-icon" viewBox="0 0 20 22" aria-hidden="true">
            {/* A play triangle with rounded corners. */}
            <path
              d="M3 3.2v15.6c0 1.5 1.6 2.4 2.9 1.7l13-7.8c1.2-.7 1.2-2.6 0-3.3l-13-7.9C4.6.7 3 1.7 3 3.2z"
              fill="currentColor"
            />
          </svg>
          Start
        </button>
      </div>
    </div>
  );

  return (
    <MenuPager
      pages={[
        { id: 'play', label: 'Play', content: playPage },
        {
          id: 'settings',
          label: 'Settings',
          content: (goTo) => (
            // Back means done with Settings: it opens at the top next time. Swiping away keeps its place.
            <OptionsScreen settings={settings} onChange={onChange} onBack={() => goTo('play', { forget: true })} />
          ),
        },
      ]}
    />
  );
}

import { modeTitle } from '../quiz/modes';
import { MAX_WEIGHT, oddsAreEqual } from '../quiz/settings';
import type { ModeId, Settings } from '../quiz/types';
import { Dialog } from './Dialog';
import { Switch } from './Switch';

interface OrderOptionsDialogProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

/** Options for random order: every type equally likely, or custom odds per type. */
export function OrderOptionsDialog({ settings, onChange, onClose }: OrderOptionsDialogProps) {
  const totalWeight = settings.modes.reduce((sum, id) => sum + settings.weights[id], 0);

  function changeWeight(id: ModeId, delta: number) {
    const weight = Math.min(MAX_WEIGHT, Math.max(0, settings.weights[id] + delta));
    onChange({ ...settings, weights: { ...settings.weights, [id]: weight } });
  }

  // Custom odds left at equal values are no different from no custom odds: turn them off on
  // close, so the menu doesn't say "Custom odds" when nothing was customised.
  function close() {
    if (settings.customOdds && oddsAreEqual(settings)) onChange({ ...settings, customOdds: false });
    onClose();
  }

  return (
    <Dialog title="Random order options" onClose={close}>
      <Switch
        label="Custom odds"
        description={
          settings.customOdds
            ? 'Pick a type at random, using the odds you set below.'
            : 'Every selected question type is equally likely.'
        }
        checked={settings.customOdds}
        onChange={(customOdds) => onChange({ ...settings, customOdds })}
      />

      {settings.customOdds &&
        (settings.modes.length === 0 ? (
          <p className="setting-help">Pick some question types first, then set their odds here.</p>
        ) : (
          <section className="weights" aria-label="Odds for each question type">
            {settings.modes.map((id) => {
              const weight = settings.weights[id];
              const title = modeTitle(id);
              const percent = totalWeight > 0 ? Math.round((weight / totalWeight) * 100) : 0;
              return (
                <div className="weight-row" key={id}>
                  <span className="weight-name">{title}</span>
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label={`Lower odds for ${title}`}
                      disabled={weight === 0}
                      onClick={() => changeWeight(id, -1)}
                    >
                      −
                    </button>
                    <span className="stepper-value" aria-live="polite">
                      {weight}
                    </span>
                    <button
                      type="button"
                      aria-label={`Raise odds for ${title}`}
                      disabled={weight === MAX_WEIGHT}
                      onClick={() => changeWeight(id, 1)}
                    >
                      +
                    </button>
                  </div>
                  <span className="weight-percent">{percent}%</span>
                </div>
              );
            })}
          </section>
        ))}
    </Dialog>
  );
}

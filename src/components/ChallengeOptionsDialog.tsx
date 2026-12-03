import { CHALLENGE_CHANCE_STEP } from '../quiz/settings';
import type { InputSettings } from '../quiz/types';
import { Dialog } from './Dialog';
import { Switch } from './Switch';

interface ChallengeOptionsDialogProps {
  input: InputSettings;
  onChange: (input: InputSettings) => void;
  onClose: () => void;
}

export function ChallengeOptionsDialog({ input, onChange, onClose }: ChallengeOptionsDialogProps) {
  const chance = input.challengeChance;
  const setChance = (next: number) =>
    onChange({ ...input, challengeChance: Math.min(100, Math.max(CHALLENGE_CHANCE_STEP, next)) });

  return (
    <Dialog title="Interval counter options" onClose={onClose}>
      <Switch
        label="Challenging mode"
        description={
          input.challenge
            ? 'Some questions ask you to respell the answer as an augmented or diminished interval.'
            : 'Every question uses the plain counter.'
        }
        checked={input.challenge}
        onChange={(challenge) => onChange({ ...input, challenge })}
      />

      {input.challenge && (
        <section className="setting">
          <h3 className="setting-label">How often</h3>
          <div className="weight-row">
            <span className="weight-name">Questions that are challenges</span>
            <div className="stepper">
              <button
                type="button"
                aria-label="Fewer challenges"
                disabled={chance <= CHALLENGE_CHANCE_STEP}
                onClick={() => setChance(chance - CHALLENGE_CHANCE_STEP)}
              >
                −
              </button>
              <span className="stepper-value" aria-live="polite">
                {chance}%
              </span>
              <button
                type="button"
                aria-label="More challenges"
                disabled={chance >= 100}
                onClick={() => setChance(chance + CHALLENGE_CHANCE_STEP)}
              >
                +
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="setting explainer">
        <h3 className="setting-label">How challenges work</h3>
        <p>
          A challenge asks for the same size of interval, spelled as an <strong>augmented</strong> or{' '}
          <strong>diminished</strong> interval. The question starts with one of the two already chosen.
        </p>
        <ul>
          <li>
            The answer is a P4 and <strong>Augmented</strong> is chosen: answer <strong>A3</strong>, which is also 5
            semitones.
          </li>
          <li>
            The answer is an M2 and <strong>Augmented</strong> is chosen: no augmented interval is 2 semitones, so tap
            the switch to change to <strong>Diminished</strong> and answer <strong>d3</strong>.
          </li>
          <li>
            Switching when the first choice would have worked gets no point, even if your answer is right. Switch only
            when you have to.
          </li>
        </ul>
        <p className="setting-help">
          Challenges come up in Tones to interval, Interval addition, and Interval subtraction. Name the interval never
          has them, because its notes fix the spelling: C → E is always a major 3rd.
        </p>
      </section>
    </Dialog>
  );
}

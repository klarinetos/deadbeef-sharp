import { useId } from 'react';

interface SwitchProps {
  label: string;
  /** Shown under the label; can change with the setting, to explain what on or off means. */
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off setting: a label on the left and a sliding switch on the right. */
export function Switch({ label, description, checked, onChange }: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <div className="switch-row">
      <div className="switch-text">
        <span className="switch-label" id={labelId}>
          {label}
        </span>
        {description && (
          <span className="switch-description" id={descriptionId}>
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        className="switch"
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" aria-hidden="true" />
      </button>
    </div>
  );
}

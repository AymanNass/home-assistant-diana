interface SwitchProps {
  /** true = tutto acceso, false = tutto spento, 'mixed' = solo alcune. */
  checked: boolean | 'mixed';
  label: string;
  onChange: () => void;
  disabled?: boolean;
}

/** Interruttore standard (role="switch"). Lo stato "misto" mostra il cursore a meta'. */
export function Switch({ checked, label, onChange, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked === 'mixed' ? 'mixed' : checked}
      className={`sw ${checked === true ? 'on' : ''} ${checked === 'mixed' ? 'mixed' : ''}`}
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
    >
      <span className="sw-label">{label}</span>
      <span className="sw-track" aria-hidden="true"><span className="sw-thumb" /></span>
    </button>
  );
}

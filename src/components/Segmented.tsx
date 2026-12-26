interface Option {
  value: string;
  label: string;
  icon?: string;
}

interface SegmentedProps {
  options: Option[];
  value: string;
  label: string;
  onChange: (value: string) => void;
  /** Solo icone: l'etichetta resta per lettori di schermo e come suggerimento al passaggio. */
  iconOnly?: boolean;
}

/** Selettore a segmenti (una sola scelta). Frecce sinistra/destra per cambiare. */
export function Segmented({ options, value, label, onChange, iconOnly }: SegmentedProps) {
  const move = (dir: 1 | -1) => {
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + dir + options.length) % options.length];
    if (next) onChange(next.value);
  };
  return (
    <div
      className={`seg ${iconOnly ? 'icon-only' : ''}`}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          className={`seg-opt ${o.value === value ? 'on' : ''}`}
          title={iconOnly ? o.label : undefined}
          onClick={(e) => { e.stopPropagation(); onChange(o.value); }}
        >
          {o.icon && <span className={`mdi ${o.icon}`} aria-hidden="true" />}
          <span className={iconOnly ? 'sr-only' : undefined}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

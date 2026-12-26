import { useEffect, useRef, useState } from 'react';

interface StepperProps {
  value: number | undefined;
  min: number;
  max: number;
  step: number;
  unit: string;
  disabled?: boolean;
  label: string;
  onCommit: (v: number) => void;
}

/** Regolazione compatta: meno / valore / piu'. Il comando parte 500 ms dopo l'ultimo tocco. */
export function TempStepper({ value, min, max, step, unit, disabled, label, onCommit }: StepperProps) {
  const [pending, setPending] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setPending(null); }, [value]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (value == null) return null;
  const shown = pending ?? value;
  const decimals = step < 1 ? 1 : 0;

  const change = (v: number) => {
    const clamped = Math.min(max, Math.max(min, v));
    const next = Number((Math.round(clamped / step) * step).toFixed(2));
    setPending(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onCommit(next), 500);
  };

  return (
    <div className={`stepper ${disabled ? 'disabled' : ''}`} role="group" aria-label={label}>
      <button type="button" className="stepper-btn" disabled={disabled || shown <= min} onClick={() => change(shown - step)} aria-label="Abbassa">
        <span className="mdi mdi-minus" />
      </button>
      <span className="stepper-val" aria-live="polite">{shown.toFixed(decimals)}<small>{unit}</small></span>
      <button type="button" className="stepper-btn" disabled={disabled || shown >= max} onClick={() => change(shown + step)} aria-label="Alza">
        <span className="mdi mdi-plus" />
      </button>
    </div>
  );
}

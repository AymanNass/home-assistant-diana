import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { HassEntities, HassEntity } from 'home-assistant-js-websocket';
import type { FloorCardSpec, FloorInfoItem } from '../types';
import { formatValue, hasValue } from '../lib/floors';
import { TempStepper } from './TempStepper';

export type CallHA = (
  domain: string,
  service: string,
  data?: Record<string, unknown>,
  target?: { entity_id: string | string[] },
) => Promise<void>;

/** Colore della tessera da accesa: luce (ambra), acqua, freddo (frigo), caldo, cancello, neutro. */
export type TileTone = 'light' | 'water' | 'cold' | 'heat' | 'gate' | 'info';

/** Stato ottimistico: cambia subito al tocco, poi segue HA; se HA non risponde torna indietro dopo 3 s. */
function useOptimistic(state: string | undefined) {
  const [opt, setOpt] = useState<boolean | null>(null);
  useEffect(() => { setOpt(null); }, [state]);
  useEffect(() => {
    if (opt === null) return;
    const t = setTimeout(() => setOpt(null), 3000);
    return () => clearTimeout(t);
  }, [opt]);
  return [opt, setOpt] as const;
}

interface TileProps {
  tone: TileTone;
  icon: string;
  name: string;
  /** Riga sotto il nome. */
  state?: ReactNode;
  /** Valore grande, per le letture. */
  value?: ReactNode;
  on?: boolean;
  alert?: boolean;
  offline?: boolean;
  /** Il tocco apre una pagina o un dettaglio: mostra la freccia. */
  opens?: boolean;
  /** Senza `onClick` la tessera e' solo da leggere. */
  onClick?: () => void;
  /** Senza effetto al tocco ma non attenuata (es. "Tutte spente"). */
  inert?: boolean;
  pressed?: boolean;
  ariaLabel?: string;
}

/** Tessera quadrata: icona in alto, valore, nome e stato in basso. Pulsante se ha `onClick`. */
export function Tile({ tone, icon, name, state, value, on, alert, offline, opens, onClick, inert, pressed, ariaLabel }: TileProps) {
  const cls = ['hm-tile', `t-${tone}`, on && 'is-on', alert && 'is-alert', offline && 'is-offline', inert && 'is-inert']
    .filter(Boolean)
    .join(' ');
  const body = (
    <span className="hm-tile-in">
      <span className="hm-tile-top">
        <span className="hm-ico" aria-hidden="true"><span className={`mdi ${icon}`} /></span>
        {opens && <span className="mdi mdi-chevron-right hm-tile-mark" aria-hidden="true" />}
      </span>
      {value != null && <span className="hm-tile-value">{value}</span>}
      <span className="hm-tile-text">
        <span className="hm-tile-name">{name}</span>
        {state != null && <span className="hm-tile-state">{state}</span>}
      </span>
    </span>
  );
  if (!onClick) return <div className={cls}>{body}</div>;
  return (
    <button
      type="button"
      className={cls}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      disabled={offline || inert}
      aria-pressed={pressed}
      aria-label={ariaLabel}
    >
      {body}
    </button>
  );
}

/** Valore con l'unita' accanto: il simbolo dei gradi resta alto e pieno, le altre unita' piu' piccole. */
export function Value({ value, unit }: { value: string; unit?: string }) {
  if (!unit) return <>{value}</>;
  return <>{value}{unit === '°' ? <span className="hm-deg">°</span> : <small>{unit}</small>}</>;
}

/** Luce o switch: il tocco accende/spegne. */
export function ToggleTile({ entityId, name, icon, state, tone = 'light', labels, callHA }: {
  entityId: string;
  name: string;
  icon: string;
  state: string | undefined;
  tone?: TileTone;
  labels?: { on: string; off: string };
  callHA: CallHA;
}) {
  const [opt, setOpt] = useOptimistic(state);
  const offline = state === undefined || state === 'unavailable';
  const on = opt ?? state === 'on';
  const words = labels ?? (tone === 'water' ? { on: 'In corso', off: 'Ferma' } : tone === 'light' ? { on: 'Accesa', off: 'Spenta' } : { on: 'Attivo', off: 'Spento' });
  return (
    <Tile
      tone={tone}
      icon={icon}
      name={name}
      state={offline ? 'Offline' : on ? words.on : words.off}
      on={on && !offline}
      offline={offline}
      pressed={on}
      ariaLabel={name}
      onClick={() => {
        setOpt(!on);
        void callHA('homeassistant', 'toggle', undefined, { entity_id: entityId });
      }}
    />
  );
}

/** Comando a impulso (cancello): accende lo switch, un'automazione lo rispegne. */
export function PulseTile({ entityId, name, icon, state, callHA }: {
  entityId: string;
  name: string;
  icon: string;
  state: string | undefined;
  callHA: CallHA;
}) {
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const offline = state === undefined || state === 'unavailable';
  const active = sent || state === 'on';
  return (
    <Tile
      tone="gate"
      icon={active ? 'mdi-gate-open' : icon}
      name={name}
      state={offline ? 'Offline' : active ? 'Comando inviato' : 'Apri'}
      on={active && !offline}
      offline={offline}
      onClick={() => {
        if (sent) return;
        setSent(true);
        timer.current = setTimeout(() => setSent(false), 2500);
        void callHA('switch', 'turn_on', undefined, { entity_id: entityId });
      }}
    />
  );
}

/** Lettura di un sensore. Il tocco apre il dettaglio (storico). */
export function ReadingTile({ entity, name, icon, tone = 'info', sub, onOpen }: {
  entity: HassEntity | undefined;
  name: string;
  icon: string;
  tone?: TileTone;
  sub?: string;
  onOpen?: () => void;
}) {
  if (!hasValue(entity)) {
    return <Tile tone={tone} icon={icon} name={name} state="Non disponibile" offline />;
  }
  const isBinary = entity.entity_id.startsWith('binary_sensor.');
  const v = formatValue(entity);
  return (
    <Tile
      tone={tone}
      icon={icon}
      name={name}
      value={isBinary ? undefined : <Value value={v.value} unit={v.unit} />}
      state={sub}
      opens={!!onOpen}
      onClick={onOpen}
    />
  );
}

/** Stato di un sensore binario (es. porta): evidenziato quando e' "on" se `warn`. */
export function StatusTile({ entity, item, icon, onOpen }: {
  entity: HassEntity | undefined;
  item: FloorInfoItem;
  icon: string;
  onOpen?: () => void;
}) {
  if (!hasValue(entity)) {
    return <Tile tone="info" icon={icon} name={item.label} state="Non disponibile" offline />;
  }
  const on = entity.state === 'on';
  const words = item.labels ?? { on: 'on', off: 'off' };
  const word = on ? words.on : words.off;
  return (
    <Tile
      tone="cold"
      icon={icon}
      name={item.label}
      state={word.charAt(0).toUpperCase() + word.slice(1)}
      alert={!!item.warn && on}
      opens={!!onOpen}
      onClick={onOpen}
    />
  );
}

/** Riassunto di un dispositivo con piu' entita' (frigorifero): le due letture, la porta, le modalita'. */
export function DeviceSummaryTile({ spec, entities, onOpen }: {
  spec: FloorCardSpec;
  entities: HassEntities;
  onOpen?: () => void;
}) {
  const readings = (spec.readings ?? []).map((r) => entities[r.entity_id]).filter(hasValue);
  const badgeEnt = spec.badge ? entities[spec.badge.entity_id] : undefined;
  const badgeOn = hasValue(badgeEnt) && badgeEnt.state === 'on';
  const activeToggles = (spec.toggles ?? []).filter((t) => entities[t.entity_id]?.state === 'on');
  if (readings.length === 0 && !hasValue(badgeEnt)) {
    return <Tile tone="cold" icon={spec.icon} name={spec.title} state="Non disponibile" offline />;
  }
  const state = spec.badge && badgeOn && spec.badge.warn
    ? `${spec.badge.label} ${spec.badge.labels?.on ?? 'aperta'}`
    : activeToggles.length > 0
      ? `${activeToggles.map((t) => t.label).join(' + ')} attivo`
      : spec.badge && hasValue(badgeEnt)
        ? `${spec.badge.label} ${spec.badge.labels?.off ?? 'chiusa'}`
        : undefined;
  const aria = [spec.title, ...(spec.readings ?? []).flatMap((r) => {
    const e = entities[r.entity_id];
    if (!hasValue(e)) return [];
    const v = formatValue(e);
    return [`${r.label} ${v.value}${v.unit}`];
  }), state].filter(Boolean).join(', ');
  return (
    <Tile
      tone="cold"
      icon={spec.icon}
      name={spec.title}
      state={state}
      alert={!!spec.badge?.warn && badgeOn}
      opens={!!onOpen}
      onClick={onOpen}
      ariaLabel={aria}
      value={
        <span className="hm-pair">
          {readings.map((e) => {
            const v = formatValue(e);
            return <span key={e.entity_id}><Value value={v.value} unit={v.unit} /></span>;
          })}
        </span>
      }
    />
  );
}

/** Temperatura desiderata del termostato: etichetta, valore grande, meno / piu'. */
export function ThermostatTile({ climate, name, callHA }: { climate: HassEntity; name: string; callHA: CallHA }) {
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const target = num(climate.attributes.temperature);
  const off = climate.state === 'off' || climate.state === 'unavailable';
  return (
    <div className={`hm-tile t-heat hm-thermo ${off ? 'is-dim' : ''}`} role="group" aria-label={name}>
      <span className="hm-tile-in">
        <span className="hm-thermo-label">{off ? `${name} · spento` : name}</span>
        {target != null ? (
          <TempStepper
            value={target}
            min={num(climate.attributes.min_temp) ?? 5}
            max={num(climate.attributes.max_temp) ?? 30}
            step={num(climate.attributes.target_temp_step) ?? 0.5}
            unit="°"
            disabled={off}
            label={name}
            onCommit={(v) => void callHA('climate', 'set_temperature', { temperature: v }, { entity_id: climate.entity_id })}
          />
        ) : (
          <span className="hm-tile-value">—</span>
        )}
      </span>
    </div>
  );
}

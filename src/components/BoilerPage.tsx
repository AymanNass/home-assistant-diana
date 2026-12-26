import { useEffect, useMemo, useRef, useState } from 'react';
import type { HassEntities, HassEntity } from 'home-assistant-js-websocket';
import { useHaTempUnit } from '../hooks/useHomeAssistant';

type CallHA = (
  domain: string,
  service: string,
  data?: Record<string, unknown>,
  target?: { entity_id: string | string[] },
) => Promise<void>;

interface Props {
  entities: HassEntities;
  callHA: CallHA;
  onOpenDetail: (entityId: string) => void;
}

// Etichette italiane per i valori più comuni (Ariston NET e simili).
// Quelli non elencati vengono mostrati così come arrivano da HA.
const LABELS: Record<string, string> = {
  off: 'Spento',
  heat: 'Riscaldamento',
  auto: 'Auto',
  heat_cool: 'Auto',
  cool: 'Raffrescamento',
  Summer: 'Estate',
  Winter: 'Inverno',
  OFF: 'Spento',
  Disabled: 'Spento',
  'Time Based': 'Programmato',
  'Always active': 'Sempre attivo',
};
const HVAC_ICON: Record<string, string> = {
  off: 'mdi-power',
  heat: 'mdi-fire',
  auto: 'mdi-autorenew',
  heat_cool: 'mdi-autorenew',
  cool: 'mdi-snowflake',
};
const HVAC_COLOR: Record<string, string> = {
  heat: '#ef4444',
  auto: '#f59e0b',
  heat_cool: '#f59e0b',
  cool: '#06b6d4',
};
const SEASON_ICON: Record<string, string> = {
  Summer: 'mdi-white-balance-sunny',
  Winter: 'mdi-snowflake',
  OFF: 'mdi-power',
};
const WH_ICON: Record<string, string> = {
  Disabled: 'mdi-power',
  'Time Based': 'mdi-calendar-clock',
  'Always active': 'mdi-water-boiler',
};

/** Etichetta italiana di una modalita' / di uno stato della caldaia. */
export const boilerLabel = (s: string) => LABELS[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
const label = boilerLabel;
const nameOf = (e: HassEntity) => (e.attributes.friendly_name as string) || e.entity_id;
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const isOff = (state: string) => ['off', 'disabled'].includes(state.toLowerCase());

/** Sensori della caldaia che vale la pena vedere, riconosciuti dalla fine dell'entity_id. */
const SENSOR_DEFS: { suffix: string; label: string; icon: string; bool?: [string, string] }[] = [
  { suffix: 'is_flame_on', label: 'Fiamma', icon: 'mdi-fire', bool: ['Accesa', 'Spenta'] },
  { suffix: 'ch_flow_temp', label: 'Mandata', icon: 'mdi-thermometer-chevron-up' },
  { suffix: 'ch_flow_setpoint_temp', label: 'Mandata impostata', icon: 'mdi-thermometer-lines' },
  { suffix: 'ch_return_temp', label: 'Ritorno', icon: 'mdi-thermometer-chevron-down' },
  { suffix: 'outside_temp', label: 'Temp. esterna', icon: 'mdi-sun-thermometer-outline' },
  { suffix: 'heating_circuit_pressure', label: 'Pressione circuito', icon: 'mdi-gauge' },
  { suffix: 'errors_count', label: 'Errori', icon: 'mdi-alert-circle-outline' },
  { suffix: 'holiday_mode', label: 'Modalità vacanza', icon: 'mdi-palm-tree', bool: ['Attiva', 'Spenta'] },
  { suffix: 'gas_consumption_for_heating_last_month', label: 'Gas riscaldamento (mese scorso)', icon: 'mdi-meter-gas' },
  { suffix: 'gas_consumption_for_water_last_month', label: 'Gas acqua calda (mese scorso)', icon: 'mdi-meter-gas' },
  { suffix: 'signal_strength', label: 'Segnale', icon: 'mdi-wifi' },
];

interface BoilerSensor {
  entity: HassEntity;
  label: string;
  icon: string;
  value: string;
}

function boilerSensors(entities: HassEntities): BoilerSensor[] {
  const all = Object.values(entities).filter(
    (e) => /^(sensor|binary_sensor)\./.test(e.entity_id) && /ariston|caldaia|boiler/i.test(e.entity_id),
  );
  const out: BoilerSensor[] = [];
  for (const def of SENSOR_DEFS) {
    const entity = all.find((e) => e.entity_id.endsWith(`_${def.suffix}`));
    if (!entity) continue;
    const unit = entity.attributes.unit_of_measurement as string | undefined;
    const missing = entity.state === 'unknown' || entity.state === 'unavailable';
    const value = missing
      ? '—'
      : def.bool
        ? entity.state === 'on' ? def.bool[0] : def.bool[1]
        : `${entity.state}${unit ? ` ${unit}` : ''}`;
    out.push({ entity, label: def.label, icon: def.icon, value });
  }
  return out;
}

const ACTION_LABEL: Record<string, string> = {
  heating: 'In riscaldamento',
  idle: 'In attesa',
  off: 'Spento',
  cooling: 'In raffrescamento',
};

/** Regolazione temperatura: valore grande, - / +, slider. Il comando parte
 *  mezzo secondo dopo l'ultimo tocco, cosi' si possono dare piu' tocchi di fila. */
function TempControl({ value, min, max, step, unit, color, disabled, onCommit }: {
  value: number | undefined;
  min: number;
  max: number;
  step: number;
  unit: string;
  color: string;
  disabled?: boolean;
  onCommit: (v: number) => void;
}) {
  const [pending, setPending] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Quando HA conferma un nuovo target, smetto di mostrare il valore "in attesa".
  useEffect(() => { setPending(null); }, [value]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (value == null) return null;
  const shown = pending ?? value;
  const decimals = step < 1 ? 1 : 0;

  const change = (v: number) => {
    const snapped = Math.round(Math.min(max, Math.max(min, v)) / step) * step;
    const next = Number(snapped.toFixed(2));
    setPending(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onCommit(next), 500);
  };

  return (
    <div className={`bo-ctl ${disabled ? 'disabled' : ''}`} style={{ '--bo-color': color } as React.CSSProperties}>
      <div className="bo-ctl-row">
        <button className="bo-step" disabled={disabled || shown <= min} onClick={() => change(shown - step)} aria-label="Abbassa">
          <span className="mdi mdi-minus" />
        </button>
        <div className="bo-target">
          <span className="bo-target-val">{shown.toFixed(decimals)}<small>{unit}</small></span>
          <span className="bo-target-label">{pending != null ? 'Imposto…' : 'Target'}</span>
        </div>
        <button className="bo-step" disabled={disabled || shown >= max} onClick={() => change(shown + step)} aria-label="Alza">
          <span className="mdi mdi-plus" />
        </button>
      </div>
      <input
        className="bo-slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        disabled={disabled}
        onChange={(ev) => change(Number(ev.target.value))}
        aria-label="Temperatura target"
      />
      <div className="bo-range"><span>{min}{unit}</span><span>{max}{unit}</span></div>
    </div>
  );
}

function ModeRow({ title, options, current, onPick, iconOf, colorOf }: {
  title: string;
  options: string[];
  current: string;
  onPick: (o: string) => void;
  iconOf: (o: string) => string;
  colorOf: (o: string) => string | undefined;
}) {
  if (options.length === 0) return null;
  return (
    <div className="bo-modes">
      <span className="bo-section-label">{title}</span>
      <div className="bo-mode-row">
        {options.map((o) => {
          const active = current === o;
          const c = colorOf(o);
          return (
            <button
              key={o}
              className={`bo-mode ${active ? 'active' : ''}`}
              style={active && c ? ({ '--bo-mode': c } as React.CSSProperties) : undefined}
              onClick={() => onPick(o)}
            >
              <span className={`mdi ${iconOf(o)}`} />
              <span>{label(o)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ClimateCard({ e, callHA, onOpenDetail, unit }: { e: HassEntity; callHA: CallHA; onOpenDetail: Props['onOpenDetail']; unit: string }) {
  const off = isOff(e.state);
  const unavailable = e.state === 'unavailable';
  const u = (e.attributes.temperature_unit as string | undefined) ?? unit;
  const cur = num(e.attributes.current_temperature);
  const target = num(e.attributes.temperature);
  const step = num(e.attributes.target_temp_step) ?? 0.5;
  const min = num(e.attributes.min_temp) ?? 5;
  const max = num(e.attributes.max_temp) ?? 30;
  const modes = (e.attributes.hvac_modes as string[]) ?? [];
  const presets = (e.attributes.preset_modes as string[]) ?? [];
  const preset = e.attributes.preset_mode as string | undefined;
  const action = e.attributes.hvac_action as string | undefined;
  const heating = action === 'heating';
  const color = heating ? '#ef4444' : HVAC_COLOR[e.state] ?? '#94a3b8';
  const entity_id = e.entity_id;

  return (
    <div className={`bo-card ${heating ? 'heating' : ''} ${off ? 'is-off' : ''}`}>
      <div className="bo-head">
        <span className={`mdi ${heating ? 'mdi-fire' : 'mdi-radiator'} bo-head-icon`} style={{ color }} />
        <div className="bo-head-text">
          <span className="bo-title">Riscaldamento</span>
          <span className="bo-status" style={{ color }}>
            {unavailable ? 'Non disponibile' : `${label(e.state)}${action ? ` · ${ACTION_LABEL[action] ?? action}` : ''}`}
          </span>
        </div>
      </div>

      {unavailable ? (
        <div className="boiler-note">Non disponibile</div>
      ) : (
        <>
          <div className="bo-current">
            <span className="bo-current-val">{cur != null ? cur.toFixed(1) : '—'}<small>{u}</small></span>
            <span className="bo-current-label">Temperatura attuale</span>
          </div>

          <TempControl
            value={target}
            min={min}
            max={max}
            step={step}
            unit={u}
            color={color}
            disabled={off}
            onCommit={(v) => void callHA('climate', 'set_temperature', { temperature: v }, { entity_id })}
          />
          {off && <div className="bo-hint">Riscaldamento spento: scegli Auto o Riscaldamento per regolare la temperatura.</div>}

          <ModeRow
            title="Modalità"
            options={modes}
            current={e.state}
            onPick={(m) => void callHA('climate', 'set_hvac_mode', { hvac_mode: m }, { entity_id })}
            iconOf={(m) => HVAC_ICON[m] ?? 'mdi-thermostat'}
            colorOf={(m) => HVAC_COLOR[m]}
          />
          <ModeRow
            title="Stagione"
            options={presets}
            current={preset ?? ''}
            onPick={(p) => void callHA('climate', 'set_preset_mode', { preset_mode: p }, { entity_id })}
            iconOf={(p) => SEASON_ICON[p] ?? 'mdi-calendar'}
            colorOf={() => '#3b82f6'}
          />

          <button className="climate-detail-btn" onClick={() => onOpenDetail(entity_id)}>
            <span className="mdi mdi-tune" /> Dettagli completi
          </button>
        </>
      )}
    </div>
  );
}

function WaterHeaterCard({ e, callHA, onOpenDetail, unit }: { e: HassEntity; callHA: CallHA; onOpenDetail: Props['onOpenDetail']; unit: string }) {
  const off = isOff(e.state);
  const unavailable = e.state === 'unavailable';
  const u = (e.attributes.temperature_unit as string | undefined) ?? unit;
  const cur = num(e.attributes.current_temperature);
  const target = num(e.attributes.temperature);
  const step = num(e.attributes.target_temp_step) ?? 1;
  const min = num(e.attributes.min_temp) ?? 35;
  const max = num(e.attributes.max_temp) ?? 65;
  const ops = (e.attributes.operation_list as string[]) ?? [];
  const color = off ? '#94a3b8' : '#f59e0b';
  const entity_id = e.entity_id;

  return (
    <div className={`bo-card water ${off ? 'is-off' : 'on'}`}>
      <div className="bo-head">
        <span className="mdi mdi-water-boiler bo-head-icon" style={{ color }} />
        <div className="bo-head-text">
          <span className="bo-title">Acqua calda</span>
          <span className="bo-status" style={{ color }}>{unavailable ? 'Non disponibile' : label(e.state)}</span>
        </div>
      </div>

      {unavailable ? (
        <div className="boiler-note">Non disponibile</div>
      ) : (
        <>
          <div className="bo-current">
            <span className="bo-current-val">{cur != null ? cur.toFixed(0) : '—'}<small>{u}</small></span>
            <span className="bo-current-label">Temperatura attuale</span>
          </div>

          <TempControl
            value={target}
            min={min}
            max={max}
            step={step}
            unit={u}
            color={color}
            disabled={off}
            onCommit={(v) => void callHA('water_heater', 'set_temperature', { temperature: v }, { entity_id })}
          />
          {off && <div className="bo-hint">Acqua calda spenta: scegli Programmato o Sempre attivo per regolare la temperatura.</div>}

          <ModeRow
            title="Funzionamento"
            options={ops}
            current={e.state}
            onPick={(o) => void callHA('water_heater', 'set_operation_mode', { operation_mode: o }, { entity_id })}
            iconOf={(o) => WH_ICON[o] ?? 'mdi-cog-outline'}
            colorOf={(o) => (isOff(o) ? undefined : '#f59e0b')}
          />

          <button className="climate-detail-btn" onClick={() => onOpenDetail(entity_id)}>
            <span className="mdi mdi-tune" /> Dettagli completi
          </button>
        </>
      )}
    </div>
  );
}

/** Gestione caldaia. Cerca da solo le entità `climate.*` e `water_heater.*`
 *  (Ariston NET, ecc.): non serve configurare nessun entity_id. */
export function BoilerPage({ entities, callHA, onOpenDetail }: Props) {
  const unit = useHaTempUnit();
  const { climates, heaters, sensors } = useMemo(() => {
    const all = Object.values(entities);
    return {
      climates: all.filter((e) => e.entity_id.startsWith('climate.')),
      heaters: all.filter((e) => e.entity_id.startsWith('water_heater.')),
      sensors: boilerSensors(entities),
    };
  }, [entities]);

  if (climates.length === 0 && heaters.length === 0) {
    return (
      <div className="climate-view">
        <div className="glass-card boiler-empty">
          <span className="mdi mdi-water-boiler-off boiler-empty-icon" />
          <h3>Caldaia non collegata</h3>
          <p>
            Home Assistant non ha ancora nessuna entità caldaia. Aggiungi l&apos;integrazione
            Ariston NET da Impostazioni, Dispositivi e servizi. Appena compare, questa pagina si
            riempie da sola con temperatura, modalità e acqua calda.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="climate-view">
      <div className="bo-grid">
        {climates.map((e) => (
          <ClimateCard key={e.entity_id} e={e} callHA={callHA} onOpenDetail={onOpenDetail} unit={unit} />
        ))}
        {heaters.map((e) => (
          <WaterHeaterCard key={e.entity_id} e={e} callHA={callHA} onOpenDetail={onOpenDetail} unit={unit} />
        ))}
      </div>

      {sensors.length > 0 && (
        <div className="glass-card boiler-sensors">
          <h3 className="block-title">Stato caldaia</h3>
          <div className="boiler-sensor-grid">
            {sensors.map((s) => (
              <button key={s.entity.entity_id} className="boiler-sensor" onClick={() => onOpenDetail(s.entity.entity_id)}>
                <span className="boiler-sensor-name"><span className={`mdi ${s.icon}`} /> {s.label}</span>
                <span className="boiler-sensor-val">{s.value}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

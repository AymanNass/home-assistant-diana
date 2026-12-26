import { useEffect, useRef, useState } from 'react';
import type { HassEntities, HassEntity } from 'home-assistant-js-websocket';
import type { DashView, HomeEntrySpec } from '../types';
import { floorViews, floorLightIds, floorLights, floorSwitches, floorStatus, countOn, hasValue, formatValue } from '../lib/floors';
import { AreaCard } from './AreaCard';
import { Switch } from './Switch';
import { Segmented } from './Segmented';
import { boilerLabel } from './BoilerPage';
import {
  type CallHA, Tile, Value, ToggleTile, PulseTile, ReadingTile, DeviceSummaryTile, ThermostatTile,
} from './HomeTiles';

interface Props {
  /** La pagina che mostra il riepilogo (porta la card `homeEntry`). */
  view: DashView;
  views: DashView[];
  entities: HassEntities;
  callHA: CallHA;
  onNavigate?: (viewId: string) => void;
  onOpenDetail?: (entityId: string) => void;
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const temp = (v: number | undefined) => (v == null ? '—' : (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace(/^-/, '\u2212'));

const MODE_ICON: Record<string, string> = {
  heat: 'mdi-fire',
  auto: 'mdi-autorenew',
  heat_cool: 'mdi-autorenew',
  cool: 'mdi-snowflake',
  off: 'mdi-power',
};

/** Prima card: i comandi a impulso (cancello) e lo spegnimento di tutte le luci della casa. */
function EntryCard({ spec, entities, callHA, lightIds, onAllOff }: {
  spec: HomeEntrySpec;
  entities: HassEntities;
  callHA: CallHA;
  lightIds: string[];
  onAllOff: (ids: string[]) => void;
}) {
  const onIds = lightIds.filter((id) => entities[id]?.state === 'on');
  const n = onIds.length;
  return (
    <AreaCard name={spec.name} icon={spec.icon} accent={spec.accent} status="Cancello e luci di tutta la casa">
      <div className="hm-grid">
        {spec.actions.map((a) => (
          <PulseTile key={a.entity_id} entityId={a.entity_id} name={a.label} icon={a.icon} state={entities[a.entity_id]?.state} callHA={callHA} />
        ))}
        <Tile
          tone="light"
          icon={n > 0 ? 'mdi-lightbulb-group' : 'mdi-lightbulb-group-off-outline'}
          name="Spegni luci"
          state={n === 0 ? 'Tutte spente' : n === 1 ? '1 accesa' : `${n} accese`}
          on={n > 0}
          inert={n === 0}
          ariaLabel={n > 0 ? `Spegni tutte le luci, ${n} accese` : 'Luci: tutte spente'}
          onClick={() => onAllOff(onIds)}
        />
      </div>
    </AreaCard>
  );
}

/** Card di un piano: stato, "Tutte le luci", una tessera per luce, switch e dispositivo. */
function FloorCard({ view, entities, callHA, onNavigate }: {
  view: DashView;
  entities: HassEntities;
  callHA: CallHA;
  onNavigate?: (viewId: string) => void;
}) {
  const ids = floorLightIds(view, entities);
  const lights = floorLights(view, entities);
  const switches = floorSwitches(view, entities);
  const on = countOn(ids, entities);
  const all: boolean | 'mixed' = ids.length > 0 && on === ids.length ? true : on > 0 ? 'mixed' : false;
  const status = floorStatus(view, entities);

  return (
    <AreaCard
      name={view.name}
      icon={view.icon}
      accent={view.accent}
     
     
      status={status.text}
      alert={status.alert}
      onOpen={onNavigate ? () => onNavigate(view.id) : undefined}
      control={ids.length > 1 ? (
        <Switch
          label="Tutte le luci"
          checked={all}
          onChange={() => void callHA('light', all === true ? 'turn_off' : 'turn_on', undefined, { entity_id: ids })}
        />
      ) : undefined}
    >
      <div className="hm-grid">
        {lights.map((l) => (
          <ToggleTile key={l.id} entityId={l.id} name={l.name} icon={l.icon} state={entities[l.id]?.state} callHA={callHA} />
        ))}
        {switches.map((s) => (
          <ToggleTile key={s.id} entityId={s.id} name={s.name} icon={s.icon} tone={s.tone ?? 'info'} state={entities[s.id]?.state} callHA={callHA} />
        ))}
        {(view.floorCards ?? []).map((c) => (
          <DeviceSummaryTile key={c.title} spec={c} entities={entities} onOpen={onNavigate ? () => onNavigate(view.id) : undefined} />
        ))}
      </div>
    </AreaCard>
  );
}

/** Card Clima: temperatura in casa, desiderata regolabile, acqua calda, esterno; modalita' in alto. */
function ClimaCard({ view, entities, callHA, onNavigate, onOpenDetail }: {
  view: DashView;
  entities: HassEntities;
  callHA: CallHA;
  onNavigate?: (viewId: string) => void;
  onOpenDetail?: (entityId: string) => void;
}) {
  const climate = Object.values(entities).find((e) => e.entity_id.startsWith('climate.'));
  const water = Object.values(entities).find((e) => e.entity_id.startsWith('water_heater.'));
  if (!climate && !water) return null;

  const open = onNavigate ? () => onNavigate(view.id) : undefined;
  const mode = climate && climate.state !== 'unavailable' ? climate.state : undefined;
  const unavailable = mode === undefined;
  const off = mode === undefined || mode === 'off';
  const heating = climate?.attributes.hvac_action === 'heating';
  const modes = ((climate?.attributes.hvac_modes as string[] | undefined) ?? []).filter((m) => MODE_ICON[m]);
  const status = mode === undefined
    ? 'Termostato non disponibile'
    : mode === 'off' ? 'Riscaldamento spento' : `${boilerLabel(mode)} · ${heating ? 'sta scaldando' : 'in attesa'}`;

  const out = view.floorInfo?.[0];
  const outSub = view.floorInfo?.[1];
  const outSubEnt = outSub ? entities[outSub.entity_id] : undefined;

  return (
    <AreaCard
      name="Clima"
      icon="mdi-thermostat"
      accent={view.accent}
     
      status={status}
      onOpen={open}
      control={climate && mode !== undefined && modes.length > 0 ? (
        <Segmented
          iconOnly
          label="Modalità riscaldamento"
          value={climate.state}
          options={modes.map((m) => ({ value: m, label: boilerLabel(m), icon: MODE_ICON[m] }))}
          onChange={(m) => void callHA('climate', 'set_hvac_mode', { hvac_mode: m }, { entity_id: climate.entity_id })}
        />
      ) : undefined}
    >
      <div className="hm-grid">
        {climate && (
          <Tile
            tone="heat"
            icon="mdi-home-thermometer"
            name="In casa"
            value={<Value value={temp(num(climate.attributes.current_temperature))} unit="°" />}
            state={unavailable ? 'Non disponibile' : off ? 'Spento' : heating ? 'Sta scaldando' : 'In attesa'}
            on={heating}
            offline={unavailable}
            opens={!!open}
            onClick={open}
          />
        )}
        {climate && !unavailable && <ThermostatTile climate={climate} name="Desiderata" callHA={callHA} />}
        {water && <WaterTile water={water} onOpen={open} />}
        {out && (
          <ReadingTile
            entity={entities[out.entity_id]}
            name={out.label}
            icon={out.icon ?? 'mdi-thermometer'}
            sub={hasValue(outSubEnt) && outSub ? `${outSub.label} ${formatValue(outSubEnt).value}${formatValue(outSubEnt).unit}` : undefined}
            onOpen={onOpenDetail ? () => onOpenDetail(out.entity_id) : undefined}
          />
        )}
      </div>
    </AreaCard>
  );
}

function WaterTile({ water, onOpen }: { water: HassEntity; onOpen?: () => void }) {
  const unavailable = water.state === 'unavailable';
  const active = !unavailable && !['off', 'disabled'].includes(water.state.toLowerCase());
  const t = num(water.attributes.current_temperature) ?? num(water.attributes.temperature);
  return (
    <Tile
      tone="heat"
      icon="mdi-water-boiler"
      name="Acqua calda"
      value={<Value value={temp(t)} unit="°" />}
      state={unavailable ? 'Non disponibile' : boilerLabel(water.state)}
      on={active}
      offline={unavailable}
      opens={!!onOpen}
      onClick={onOpen}
    />
  );
}

/** Avviso in basso dopo "spegni tutte le luci", con Annulla per riaccendere le stesse. */
function UndoToast({ count, onUndo, onClose }: { count: number; onUndo: () => void; onClose: () => void }) {
  // Il genitore si ridisegna a ogni aggiornamento di HA: il timer non deve ripartire ogni volta.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const t = setTimeout(() => close.current(), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="hm-toast" role="status">
      <span className="mdi mdi-lightbulb-off-outline" aria-hidden="true" />
      <span>{count === 1 ? 'Spenta 1 luce' : `Spente ${count} luci`}</span>
      <button type="button" onClick={onUndo}>Annulla</button>
    </div>
  );
}

/** Riepilogo della casa: card con foto per ingresso, piani e clima; tessere quadrate tutte uguali. */
export function FloorsOverview({ view, views, entities, callHA, onNavigate, onOpenDetail }: Props) {
  const [undo, setUndo] = useState<{ ids: string[]; key: number } | null>(null);
  const key = useRef(0);
  const floors = floorViews(views);
  const boiler = views.find((v) => v.kind === 'boiler');
  if (floors.length === 0 && !boiler && !view.homeEntry) return null;

  const allIds = floors.flatMap((f) => floorLightIds(f, entities));
  const allOff = (ids: string[]) => {
    if (ids.length === 0) return;
    void callHA('light', 'turn_off', undefined, { entity_id: ids });
    key.current += 1;
    setUndo({ ids, key: key.current });
  };

  return (
    <div className="hm">
      {/* Il contenitore delle query sta qui dentro: l'avviso fisso sotto non deve esserne figlio. */}
      <div className="hm-shell">
        <div className="hm-areas">
          {view.homeEntry && (
            <EntryCard spec={view.homeEntry} entities={entities} callHA={callHA} lightIds={allIds} onAllOff={allOff} />
          )}
          {floors.map((f) => (
            <FloorCard key={f.id} view={f} entities={entities} callHA={callHA} onNavigate={onNavigate} />
          ))}
          {boiler && <ClimaCard view={boiler} entities={entities} callHA={callHA} onNavigate={onNavigate} onOpenDetail={onOpenDetail} />}
        </div>
      </div>
      {undo && (
        <UndoToast
          key={undo.key}
          count={undo.ids.length}
          onUndo={() => {
            void callHA('light', 'turn_on', undefined, { entity_id: undo.ids });
            setUndo(null);
          }}
          onClose={() => setUndo(null)}
        />
      )}
    </div>
  );
}

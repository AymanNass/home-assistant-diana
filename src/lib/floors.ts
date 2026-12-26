import type { HassEntities, HassEntity } from 'home-assistant-js-websocket';
import type { DashView } from '../types';
import { viewRows } from './layout';

/** entity_id delle luci di una pagina-piano che esistono davvero e non sono
 *  "unavailable" (cosi' un relè offline non rompe "Spegni piano"). */
export function floorLightIds(view: DashView, entities: HassEntities): string[] {
  const ids = new Set<string>();
  for (const row of viewRows(view)) {
    for (const col of row.columns) {
      for (const e of col.entities) {
        for (const id of [e.entity_id, e.split?.left.entity_id, e.split?.right.entity_id]) {
          if (id && id.startsWith('light.') && entities[id] && entities[id].state !== 'unavailable') {
            ids.add(id);
          }
        }
      }
    }
  }
  return [...ids];
}

export function countOn(ids: string[], entities: HassEntities): number {
  return ids.filter((id) => entities[id]?.state === 'on').length;
}

/** Le pagine marcate `floor: true`, nell'ordine in cui compaiono. */
export function floorViews(views: DashView[]): DashView[] {
  return views.filter((v) => v.floor);
}

export interface FloorLight {
  id: string;
  name: string;
  icon: string;
  /** false se il relè è offline: si mostra ma non si comanda. */
  available: boolean;
}

/** Le luci di una pagina-piano, nell'ordine della pagina, con nome e icona. */
export function floorLights(view: DashView, entities: HassEntities): FloorLight[] {
  const seen = new Set<string>();
  const out: FloorLight[] = [];
  for (const row of viewRows(view)) {
    for (const col of row.columns) {
      for (const e of col.entities) {
        const ids = e.split ? [e.split.left.entity_id, e.split.right.entity_id] : [e.entity_id];
        for (const id of ids) {
          const ent = entities[id];
          if (!id.startsWith('light.') || !ent || seen.has(id)) continue;
          seen.add(id);
          out.push({
            id,
            name: e.split ? (id === e.split.left.entity_id ? e.split.left.label : e.split.right.label) : e.name || (ent.attributes.friendly_name as string) || id,
            icon: e.icon || 'mdi-lightbulb',
            available: ent.state !== 'unavailable',
          });
        }
      }
    }
  }
  return out;
}

export interface FloorSwitch {
  id: string;
  name: string;
  icon: string;
  tone?: 'water';
}

/** Gli switch (non luci) di una pagina-piano, es. le zone dell'irrigazione. */
export function floorSwitches(view: DashView, entities: HassEntities): FloorSwitch[] {
  const out: FloorSwitch[] = [];
  for (const row of viewRows(view)) {
    for (const col of row.columns) {
      for (const e of col.entities) {
        const ent = entities[e.entity_id];
        if (!e.entity_id.startsWith('switch.') || !ent || out.some((s) => s.id === e.entity_id)) continue;
        out.push({
          id: e.entity_id,
          name: e.name || (ent.attributes.friendly_name as string) || e.entity_id,
          icon: e.icon || 'mdi-toggle-switch-outline',
          tone: e.tone,
        });
      }
    }
  }
  return out;
}

/** Stato di una pagina-piano in una riga: porta del frigo aperta (avviso), poi luci, irrigazione, prima lettura. */
export function floorStatus(view: DashView, entities: HassEntities): { text: string; alert: boolean } {
  const door = (view.floorCards ?? []).find((c) => c.badge?.warn && entities[c.badge.entity_id]?.state === 'on');
  if (door?.badge) {
    return { text: `${door.title}: ${door.badge.label.toLowerCase()} ${door.badge.labels?.on ?? 'aperta'}`, alert: true };
  }
  const on = countOn(floorLightIds(view, entities), entities);
  const watering = floorSwitches(view, entities).some((s) => s.tone === 'water' && entities[s.id]?.state === 'on');
  const info = view.floorInfo?.[0];
  const infoEnt = info ? entities[info.entity_id] : undefined;
  let reading = '';
  if (info && hasValue(infoEnt)) {
    const v = formatValue(infoEnt);
    reading = `${info.label.toLowerCase()} ${v.value}${v.unit}`;
  }
  const parts = [lightsStatus(on, floorLights(view, entities).length), watering ? 'irrigazione in corso' : '', reading];
  return { text: parts.filter(Boolean).join(' · '), alert: false };
}

/** Riga di stato delle luci di un'area: "Luci spente", "2 di 4 accese", "Tutte accese". */
export function lightsStatus(on: number, total: number): string {
  if (total === 0) return '';
  if (on === 0) return total === 1 ? 'Luce spenta' : 'Luci spente';
  if (on === total) return total === 1 ? 'Luce accesa' : 'Tutte accese';
  return `${on} di ${total} accese`;
}

const MISSING = new Set(['unavailable', 'unknown']);

/** true se l'entita' c'e' e ha un valore (non unavailable/unknown). */
export function hasValue(e: HassEntity | undefined): e is HassEntity {
  return !!e && !MISSING.has(e.state);
}

/** Valore leggibile di un sensore: numeri con al massimo un decimale, meno tipografico. */
export function formatValue(e: HassEntity): { value: string; unit: string } {
  const unit = (e.attributes.unit_of_measurement as string | undefined) ?? '';
  const n = Number(e.state);
  let value = e.state;
  if (e.state.trim() !== '' && Number.isFinite(n)) {
    value = Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  return { value: value.replace(/^-/, '\u2212'), unit: unit === '°C' || unit === '°F' ? '°' : unit };
}

import type { CSSProperties, ReactNode } from 'react';
import type { HassEntities } from 'home-assistant-js-websocket';
import type { DashView, FloorCardSpec } from '../types';
import { viewRows } from '../lib/layout';
import { floorLightIds, floorStatus, countOn } from '../lib/floors';
import { AreaCard } from './AreaCard';
import { Switch } from './Switch';
import { type CallHA, ToggleTile, ReadingTile, StatusTile } from './HomeTiles';

interface Props {
  view: DashView;
  entities: HassEntities;
  callHA: CallHA;
  onOpenDetail?: (entityId: string) => void;
}

interface Group {
  title: string;
  tiles: ReactNode[];
}

const DOMAIN_ICON: Record<string, string> = {
  light: 'mdi-lightbulb',
  switch: 'mdi-toggle-switch-outline',
  sensor: 'mdi-gauge',
  number: 'mdi-gauge',
};

/** Le tessere di un dispositivo con piu' entita' (es. frigorifero): letture, porta, modalita'. */
function deviceTiles(card: FloorCardSpec, entities: HassEntities, callHA: CallHA, onOpenDetail?: (id: string) => void): ReactNode[] {
  const open = (id: string) => (onOpenDetail ? () => onOpenDetail(id) : undefined);
  return [
    ...(card.readings ?? []).map((r) => (
      <ReadingTile key={r.entity_id} entity={entities[r.entity_id]} name={r.label} icon={r.icon ?? card.icon} tone="cold" onOpen={open(r.entity_id)} />
    )),
    ...(card.badge ? [<StatusTile key={card.badge.entity_id} entity={entities[card.badge.entity_id]} item={card.badge} icon={card.badge.icon ?? card.icon} />] : []),
    ...(card.toggles ?? [])
      .filter((t) => entities[t.entity_id])
      .map((t) => (
        <ToggleTile key={t.entity_id} entityId={t.entity_id} name={t.label} icon={t.icon ?? 'mdi-toggle-switch-outline'} tone="cold" state={entities[t.entity_id].state} callHA={callHA} />
      )),
  ];
}

/** Pagina di un piano: intestazione con "Tutte le luci", poi i gruppi di tessere quadrate. */
export function FloorPage({ view, entities, callHA, onOpenDetail }: Props) {
  const ids = floorLightIds(view, entities);
  const on = countOn(ids, entities);
  const all: boolean | 'mixed' = ids.length > 0 && on === ids.length ? true : on > 0 ? 'mixed' : false;
  const status = floorStatus(view, entities);

  const groups: Group[] = [];
  for (const row of viewRows(view)) {
    for (const col of row.columns) {
      const tiles = col.entities.flatMap((e) => {
        const ent = entities[e.entity_id];
        if (!ent) return [];
        const domain = e.entity_id.split('.')[0];
        const name = e.name || (ent.attributes.friendly_name as string) || e.entity_id;
        const icon = e.icon || DOMAIN_ICON[domain] || 'mdi-help-circle-outline';
        if (domain === 'light' || domain === 'switch') {
          return [
            <ToggleTile
              key={e.entity_id}
              entityId={e.entity_id}
              name={name}
              icon={icon}
              tone={domain === 'light' ? 'light' : e.tone ?? 'info'}
              state={ent.state}
              callHA={callHA}
            />,
          ];
        }
        if (domain === 'sensor' || domain === 'number') {
          return [<ReadingTile key={e.entity_id} entity={ent} name={name} icon={icon} onOpen={onOpenDetail ? () => onOpenDetail(e.entity_id) : undefined} />];
        }
        return [];
      });
      if (tiles.length > 0) groups.push({ title: col.title ?? '', tiles });
    }
  }
  for (const card of view.floorCards ?? []) {
    const tiles = deviceTiles(card, entities, callHA, onOpenDetail);
    if (tiles.length > 0) groups.push({ title: card.title, tiles });
  }
  if (view.floorInfo && view.floorInfo.length > 0) {
    groups.push({
      title: 'Sensori',
      tiles: view.floorInfo.map((item) => (
        <ReadingTile
          key={item.entity_id}
          entity={entities[item.entity_id]}
          name={item.label}
          icon={item.icon ?? 'mdi-gauge'}
          onOpen={onOpenDetail ? () => onOpenDetail(item.entity_id) : undefined}
        />
      )),
    });
  }

  return (
    <div className="hm hm-page">
      <AreaCard
        hero
        name={view.name}
        icon={view.icon}
        accent={view.accent}
        status={status.text}
        alert={status.alert}
        control={ids.length > 1 ? (
          <Switch
            label="Tutte le luci"
            checked={all}
            onChange={() => void callHA('light', all === true ? 'turn_off' : 'turn_on', undefined, { entity_id: ids })}
          />
        ) : undefined}
      />
      <div className="hm-groups">
        {groups.map((g, i) => (
          <section key={`${g.title}-${i}`} className="hm-group" style={{ '--n': g.tiles.length } as CSSProperties}>
            {g.title && <h2 className="hm-group-title">{g.title}</h2>}
            <div className="hm-group-grid">{g.tiles}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

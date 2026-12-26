// Configurazione della dashboard di Diana (questa cartella e' solo sua).
//
// Entità lette dal suo HA il 2026-12-19 e il 2026-12-26.
// Cose che da lei non esistono (TV, robot, tapparelle, musica, consumi,
// calendari) sono lasciate vuote: i componenti nascondono le entità mancanti.
import type { SceneConfig, PersonConfig, Room, DashView } from './types';
import { getHaUrl, getHaToken } from './settings';


export let HA_URL = getHaUrl();
export let HA_TOKEN = getHaToken();

/** Re-read the effective connection (used after hydrating from the server). */
export function refreshConnection(): void {
  HA_URL = getHaUrl();
  HA_TOKEN = getHaToken();
}

// Nessuna scena/script da lei.
export const scenes: SceneConfig[] = [];

// Solo chi vive in casa: person.ayman_nass non ha un tracker e risulterebbe sempre "Fuori".
export const persons: PersonConfig[] = [
  { entity_id: 'person.casa_di_diana_e_lorenzo', name: 'Diana e Lorenzo' },
];

// ── Stanze (usate dalla barra stanze) ─────────────────────────────────

const taverna: Room = {
  id: 'taverna',
  name: 'Taverna',
  icon: 'mdi-glass-mug-variant',
  entities: [
    { entity_id: 'light.luce_taverna', name: 'Taverna', icon: 'mdi-ceiling-light' },
    { entity_id: 'light.luce_scale_taverna', name: 'Scale', icon: 'mdi-stairs' },
    { entity_id: 'light.luce_corridoio_taverna', name: 'Corridoio', icon: 'mdi-spotlight-beam' },
    { entity_id: 'light.luce_lavanderia', name: 'Lavanderia', icon: 'mdi-washing-machine' },
  ],
};

const pianoTerra: Room = {
  id: 'piano-terra',
  name: 'Piano terra',
  icon: 'mdi-sofa',
  entities: [
    { entity_id: 'light.luce_ingresso', name: 'Ingresso', icon: 'mdi-door-open' },
    { entity_id: 'light.luce_sala', name: 'Sala', icon: 'mdi-sofa' },
    { entity_id: 'light.luce_cucina', name: 'Cucina', icon: 'mdi-silverware-fork-knife' },
  ],
};

const pianoSopra: Room = {
  id: 'piano-sopra',
  name: 'Piano sopra',
  icon: 'mdi-bed',
  entities: [
    { entity_id: 'light.cameretta_luce_cameretta', name: 'Cameretta', icon: 'mdi-teddy-bear' },
    { entity_id: 'light.luce_bagnetto', name: 'Bagnetto', icon: 'mdi-shower' },
  ],
};

const esterno: Room = {
  id: 'esterno',
  name: 'Esterno',
  icon: 'mdi-tree',
  entities: [
    { entity_id: 'light.luce_giardino', name: 'Giardino' },
    { entity_id: 'light.esterno_ingresso', name: 'Esterno ingresso' },
    { entity_id: 'switch.0xa4c13899c0292907', name: 'Cancello' },
  ],
};

export const rooms: Room[] = [taverna, pianoTerra, pianoSopra, esterno];

export const cameras: { entity_id: string; name: string }[] = [];

// ── Musica: non presente da lei ───────────────────────────────────────

export const spotifyPlaylists: { name: string; uri: string; icon: string }[] = [];
export const spotifyDevices: { name: string; deviceName: string; icon: string }[] = [];

export const SPOTIFY_PLAYER = 'media_player.spotify';

export interface MusicPlaylist {
  name: string;
  uri: string;
  image?: string;
  icon?: string;
}
export const musicPlaylists: MusicPlaylist[] = [];

export interface MusicDevice {
  name: string;
  source: string;
  entity_id: string;
  icon: string;
}
export const musicDevices: MusicDevice[] = [];

export const locks: { entity_id: string; name: string }[] = [];
export const climateEntities: { entity_id: string; name: string }[] = [];

// ── Sensori ───────────────────────────────────────────────────────────

export const sensorWidgets = [
  { entity_id: 'sensor.0xa4c13848144917bb_temperature', name: 'Temp. Giardino', icon: 'mdi-thermometer', unit: '°C' },
  { entity_id: 'sensor.0xa4c13848144917bb_soil_moisture', name: 'Umidità terreno', icon: 'mdi-flower', unit: '%' },
];

export const plantMoisture = {
  thirstyBelow: 50,
  criticalBelow: 35,
} as const;

export interface PlantSensor {
  name: string;
  moistureId: string;
  tempId?: string;
  icon?: string;
  image?: string;
}

export const plants: PlantSensor[] = [
  {
    name: 'Giardino',
    moistureId: 'sensor.0xa4c13848144917bb_soil_moisture',
    tempId: 'sensor.0xa4c13848144917bb_temperature',
    icon: 'mdi-flower',
  },
];

// ── Viste: un "piano" per pagina ──────────────────────────────────────

const lightSection = (room: Room, color = '#f59e0b') => ({
  title: 'Luci',
  icon: room.icon,
  color,
  entities: room.entities,
});

// Frigorifero (Piano terra): una tessera nel riepilogo, un gruppo di tessere nella pagina.
const fridgeCard = {
  title: 'Frigorifero',
  icon: 'mdi-fridge',
  badge: { entity_id: 'binary_sensor.frigorifero_porta', label: 'Porta', icon: 'mdi-door', labels: { on: 'aperta', off: 'chiusa' }, warn: true },
  readings: [
    { entity_id: 'number.frigorifero_temperatura_fridge', label: 'Frigo', icon: 'mdi-fridge-outline' },
    { entity_id: 'number.frigorifero_temperatura_freezer', label: 'Freezer', icon: 'mdi-snowflake-thermometer' },
  ],
  toggles: [
    { entity_id: 'switch.frigorifero_express_cool', label: 'Express cool', icon: 'mdi-snowflake' },
    { entity_id: 'switch.frigorifero_express_mode', label: 'Express mode', icon: 'mdi-flash' },
  ],
};

export const views: DashView[] = [
  {
    id: 'main',
    name: 'Casa',
    icon: 'mdi-home',
    floorOverview: true,
    // Prima card del riepilogo: il cancello (impulso; lo rispegne automation.cancello_auto_off)
    // e lo spegnimento di tutte le luci.
    homeEntry: {
      name: 'Ingresso',
      icon: 'mdi-gate',
      accent: '#4fb8b0',
      actions: [{ entity_id: 'switch.0xa4c13899c0292907', label: 'Cancello', icon: 'mdi-gate' }],
    },
    scenes: [],
    sections: [],
  },
  {
    id: 'taverna',
    floor: true,
    name: 'Taverna',
    icon: 'mdi-glass-mug-variant',
    accent: '#e0894f',
    sections: [lightSection(taverna)],
  },
  {
    id: 'piano-terra',
    floor: true,
    floorCards: [fridgeCard],
    name: 'Piano terra',
    shortName: 'P. terra',
    icon: 'mdi-sofa',
    accent: '#e46f8a',
    sections: [lightSection(pianoTerra)],
  },
  {
    id: 'piano-sopra',
    floor: true,
    name: 'Piano sopra',
    shortName: 'P. sopra',
    icon: 'mdi-bed',
    accent: '#9d8cff',
    sections: [lightSection(pianoSopra)],
  },
  {
    id: 'giardino',
    name: 'Giardino',
    icon: 'mdi-flower',
    floor: true,
    accent: '#6ccf5f',
    floorInfo: [
      { entity_id: 'sensor.0xa4c13848144917bb_soil_moisture', label: 'Umidità terreno', icon: 'mdi-water-percent' },
      { entity_id: 'sensor.0xa4c13848144917bb_temperature', label: 'Temperatura', icon: 'mdi-thermometer' },
      { entity_id: 'sensor.0xa4c13848144917bb_illuminance', label: 'Luce', icon: 'mdi-white-balance-sunny' },
      { entity_id: 'sensor.0xa4c13848144917bb_soil_fertility', label: 'Fertilità', icon: 'mdi-leaf' },
      { entity_id: 'sensor.0xa4c13848144917bb_battery', label: 'Batteria sensore', icon: 'mdi-battery' },
      { entity_id: 'sensor.0xc02cedfffe7315e5_battery', label: 'Batteria irrigatore', icon: 'mdi-battery' },
    ],
    sections: [
      {
        title: 'Luci',
        icon: 'mdi-outdoor-lamp',
        color: '#f59e0b',
        entities: [
          { entity_id: 'light.luce_giardino', name: 'Giardino', icon: 'mdi-outdoor-lamp' },
          { entity_id: 'light.esterno_ingresso', name: 'Esterno ingresso', icon: 'mdi-wall-sconce-flat' },
        ],
      },
      {
        title: 'Irrigazione',
        icon: 'mdi-sprinkler-variant',
        color: '#06b6d4',
        entities: [
          { entity_id: 'switch.0xc02cedfffe7315e5_l1', name: 'Zona 1', icon: 'mdi-sprinkler-variant', tone: 'water' },
          { entity_id: 'switch.0xc02cedfffe7315e5_l2', name: 'Zona 2', icon: 'mdi-sprinkler-variant', tone: 'water' },
        ],
      },
    ],
  },
  {
    id: 'caldaia',
    name: 'Caldaia',
    icon: 'mdi-water-boiler',
    kind: 'boiler' as DashView['kind'],
    accent: '#ff7a50',
    // Le prime due vanno anche nella card Clima del riepilogo (valore e riga sotto).
    floorInfo: [
      { entity_id: 'sensor.termostato_ariston_outside_temp', label: 'Esterno', icon: 'mdi-sun-thermometer-outline' },
      { entity_id: 'sensor.0xa4c13848144917bb_humidity', label: 'Umidità', icon: 'mdi-water-percent' },
      { entity_id: 'sensor.0xa4c13848144917bb_temperature', label: 'Giardino', icon: 'mdi-thermometer' },
    ],
    sections: [],
  },
  {
    id: 'automations',
    name: 'Automazioni',
    icon: 'mdi-text-box-search-outline',
    kind: 'automations' as DashView['kind'],
    sections: [],
  },
  {
    id: 'shopping',
    name: 'Spesa',
    icon: 'mdi-cart',
    kind: 'shopping' as DashView['kind'],
    sections: [],
  },
];

// Albero di Natale: non presente da lei (il tile si nasconde se l'entità manca).
export const christmasTree = {
  switchId: 'switch.albero_di_natale',
  powerId: 'sensor.albero_di_natale_potenza',
} as const;

// Consumi: nessuna presa con misura da lei.
export interface EnergyDevice {
  id: string;
  name: string;
  icon: string;
  color: string;
  energyId: string;
  powerId: string;
}
export const energyDevices: EnergyDevice[] = [];
export const energyPricePerKwh = 0.3;
export const energyRunningWatts = 10;

export const defaultPantryItems: string[] = [
  'Latte',
  'Pane',
  'Uova',
  'Pasta',
  'Riso',
  'Caffè',
  'Zucchero',
  'Sale',
  'Olio',
  'Burro',
  'Acqua',
  'Carta igienica',
  'Detersivo piatti',
  'Spazzatura (sacchetti)',
];

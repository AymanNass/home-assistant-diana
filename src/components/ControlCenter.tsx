interface Props {
  callHA: (domain: string, service: string, data?: Record<string, unknown>, target?: { entity_id: string | string[] }) => Promise<void>;
  entities?: Record<string, unknown>;
}

interface Routine {
  entity?: string;
  id: string;
  icon: string;
  label: string;
  color: string;
  action: () => void;
}

/** A small grouped control: a label + 2+ icon-only sub-buttons. */
interface Cluster {
  id: string;
  label: string;
  icon: string;
  items: { id: string; icon: string; title: string; badge?: string; color: string; action: () => void; requires?: string }[];
}

/** Entita' che danno al Control Center qualcosa oltre al gruppo "Spegni":
 *  routine, scene e script usati sotto (tenere allineato se se ne aggiungono). */
const EXTRA_IDS = [
  'automation.pulsantiera_corridoio_tasto_1_i_m_back',
  'automation.pulsantiera_corridoio_tasto_2_i_m_leaving',
  'script.weekend_away',
  'scene.buonanotte',
  'scene.riposo',
  'scene.cinema',
  'scene.buongiorno',
  'script.chiudi_tapparelle_17',
  'script.apri_tutte_le_tapparelle',
  'script.fai_suonare_telefono_ayman',
  'script.fai_suonare_telefono_martina',
];

/** false se in questa casa il Control Center mostrerebbe solo "Spegni" (che la homepage gia' offre). */
export function controlCenterHasExtras(entities?: Record<string, unknown>): boolean {
  // Finche' HA non ha mandato gli stati non si sa: si mostra (come prima).
  if (!entities || Object.keys(entities).length === 0) return true;
  return EXTRA_IDS.some((id) => !!entities[id]);
}

export function ControlCenter({ callHA, entities }: Props) {
  // Senza `entities` mostra tutto (comportamento storico); con `entities` nasconde
  // le azioni che puntano a automazioni/scene/script che nella casa non esistono.
  const has = (id: string) => !entities || !!entities[id];
  // ── Hero: Sono tornato / Vado via ──
  // Lanciano le stesse automazioni dei tasti 1 e 2 della pulsantiera del
  // corridoio, così pulsantiera fisica e dashboard fanno esattamente la
  // stessa cosa e c'è un solo posto in cui cambiare il comportamento.
  const sonoTornato = () =>
    callHA('automation', 'trigger', undefined, { entity_id: 'automation.pulsantiera_corridoio_tasto_1_i_m_back' });

  const vadoVia = () => {
    if (confirm('Uscendo: spengo tutto e chiudo le tapparelle. Confermi?'))
      callHA('automation', 'trigger', undefined, { entity_id: 'automation.pulsantiera_corridoio_tasto_2_i_m_leaving' });
  };

  /**
   * Variante di "Vado via" che forza la chiusura delle tapparelle.
   * È l'equivalente della doppia pressione sul tasto 2 della pulsantiera:
   * stessa automazione, così il comportamento resta definito in HA e non
   * duplicato qui.
   */
  const vadoViaConTapparelle = () => {
    if (confirm('Uscendo: spengo tutto e forzo la chiusura di tutte le tapparelle. Confermi?'))
      callHA('automation', 'trigger', undefined, {
        entity_id: 'automation.pulsantiera_corridoio_tasto_2_doppio_spegni_tutto_chiudi_tapparelle',
      });
  };

  /**
   * "Weekend / Vacanza": grande spegnimento per assenze lunghe. Chiama lo
   * script HA `weekend_away` (unica fonte di verità, così funziona anche da
   * voce/app): luci off, tapparelle chiuse, clima off, musica/TV off, presa
   * del robot off e vacation mode ON. A differenza di "Vado via" quotidiano,
   * QUESTO spegne la presa del robot — che nell'uso normale resta sempre
   * alimentato.
   */
  const weekendAway = () => {
    if (confirm('Parti per il weekend? Spengo luci, clima, musica e TV, chiudo le tapparelle, spengo la presa del robot e attivo la modalità vacanza. Confermi?'))
      callHA('script', 'turn_on', undefined, { entity_id: 'script.weekend_away' });
  };

  // ── Routines (scenes) ──
  const routines: Routine[] = [
    { entity: 'scene.buonanotte', id: 'buonanotte', icon: 'mdi-weather-night', label: 'Buonanotte', color: '#8b5cf6', action: () => callHA('scene', 'turn_on', undefined, { entity_id: 'scene.buonanotte' }) },
    { entity: 'scene.riposo', id: 'riposo', icon: 'mdi-power-sleep', label: 'Riposo', color: '#6366f1', action: () => callHA('scene', 'turn_on', undefined, { entity_id: 'scene.riposo' }) },
    { entity: 'scene.cinema', id: 'cinema', icon: 'mdi-movie-open', label: 'Cinema', color: '#a855f7', action: () => callHA('scene', 'turn_on', undefined, { entity_id: 'scene.cinema' }) },
    { entity: 'scene.buongiorno', id: 'buongiorno', icon: 'mdi-weather-sunny', label: 'Buongiorno', color: '#f59e0b', action: () => callHA('scene', 'turn_on', undefined, { entity_id: 'scene.buongiorno' }) },
  ];

  const visibleRoutines = routines.filter((r) => !r.entity || has(r.entity));
  const anyHero =
    has('automation.pulsantiera_corridoio_tasto_1_i_m_back') ||
    has('automation.pulsantiera_corridoio_tasto_2_i_m_leaving') ||
    has('script.weekend_away');

  const spegniTutto = () => {
    if (confirm('Spengo tutto (luci, clima, audio)?')) {
      callHA('light', 'turn_off', undefined, { entity_id: 'all' });
      const ac = ['climate.condizionatore_camera_da_letto', 'climate.condizionatore_soggiorno_2'].filter(has);
      if (ac.length) callHA('climate', 'turn_off', undefined, { entity_id: ac });
      const mp = ['media_player.echo_dot_di_martina', 'media_player.3o_echo_dot_di_martina', 'media_player.echo_dot_bagno'].filter(has);
      if (mp.length) callHA('media_player', 'media_stop', undefined, { entity_id: mp });
    }
  };

  // ── Quick action clusters (grouped, compact) ──
  const clusters: Cluster[] = [
    {
      id: 'spegni', label: 'Spegni', icon: 'mdi-power',
      items: [
        { id: 'alloff', icon: 'mdi-power', title: 'Spegni tutto', color: '#ef4444', action: spegniTutto },
        { id: 'lightsoff', icon: 'mdi-lightbulb-off', title: 'Spegni luci', color: '#f59e0b', action: () => callHA('light', 'turn_off', undefined, { entity_id: 'all' }) },
      ],
    },
    {
      id: 'tapparelle', label: 'Tapparelle', icon: 'mdi-blinds',
      items: [
        { requires: 'script.chiudi_tapparelle_17', id: 'coverclose', icon: 'mdi-arrow-down', title: 'Chiudi tapparelle', color: '#0ea5e9', action: () => callHA('script', 'turn_on', undefined, { entity_id: 'script.chiudi_tapparelle_17' }) },
        { requires: 'script.apri_tutte_le_tapparelle', id: 'coveropen', icon: 'mdi-arrow-up', title: 'Apri tapparelle', color: '#10b981', action: () => callHA('script', 'turn_on', undefined, { entity_id: 'script.apri_tutte_le_tapparelle' }) },
      ],
    },
    {
      id: 'phones', label: 'Trova iPhone', icon: 'mdi-cellphone-sound',
      items: [
        { requires: 'script.fai_suonare_telefono_ayman', id: 'findayman', icon: 'mdi-cellphone-sound', title: 'Trova iPhone Ayman', badge: 'A', color: '#0ea5e9', action: () => callHA('script', 'turn_on', undefined, { entity_id: 'script.fai_suonare_telefono_ayman' }) },
        { requires: 'script.fai_suonare_telefono_martina', id: 'findmarti', icon: 'mdi-cellphone-sound', title: 'Trova iPhone Martina', badge: 'M', color: '#ec4899', action: () => callHA('script', 'turn_on', undefined, { entity_id: 'script.fai_suonare_telefono_martina' }) },
      ],
    },
  ];

  const visibleClusters = clusters
    .map((c) => ({ ...c, items: c.items.filter((it) => !it.requires || has(it.requires)) }))
    .filter((c) => c.items.length > 0);
  // Se resta solo il gruppo "Spegni" (che duplica "Spegni tutto" della homepage) niente barra.
  if (!controlCenterHasExtras(entities)) return null;

  return (
    <div className="cc">
      {/* Hero routines */}
      {has('automation.pulsantiera_corridoio_tasto_1_i_m_back') && (
      <button className="cc-hero cc-hero-back" onClick={sonoTornato}>
        <span className="mdi mdi-home-import-outline" />
        <span>Sono tornato</span>
      </button>
      )}
      {/* Pulsante diviso: azione principale + variante "con tapparelle".
          Due <button> affiancati, non annidati: un bottone non può contenerne
          un altro, e servono comunque due bersagli distinti. */}
      {has('automation.pulsantiera_corridoio_tasto_2_i_m_leaving') && (
      <div className="cc-hero-split cc-hero-leave">
        <button className="cc-hero" onClick={vadoVia}>
          <span className="mdi mdi-exit-run" />
          <span>Vado via</span>
        </button>
        {has('automation.pulsantiera_corridoio_tasto_2_doppio_spegni_tutto_chiudi_tapparelle') && (
        <button
          className="cc-hero-extra"
          onClick={vadoViaConTapparelle}
          title="Vado via e forza la chiusura delle tapparelle"
          aria-label="Vado via e forza la chiusura delle tapparelle"
        >
          <span className="mdi mdi-blinds" />
        </button>
        )}
      </div>
      )}

      {/* Weekend / vacanza: spegnimento grande, include la presa del robot */}
      {has('script.weekend_away') && (
      <button className="cc-hero cc-hero-weekend" onClick={weekendAway}>
        <span className="mdi mdi-bag-suitcase" />
        <span>Weekend / Vacanza</span>
      </button>
      )}

      {anyHero && <div className="cc-divider" />}

      {/* Routines */}
      {visibleRoutines.map((r) => (
        <button key={r.id} className="cc-btn" onClick={r.action}>
          <span className={`mdi ${r.icon}`} style={{ color: r.color }} />
          <span className="cc-btn-label">{r.label}</span>
        </button>
      ))}

      {visibleRoutines.length > 0 && <div className="cc-divider" />}

      {/* Quick-action clusters */}
      {visibleClusters.map((c) => (
        <div key={c.id} className="cc-cluster">
          <span className="cc-cluster-label">
            <span className={`mdi ${c.icon}`} /> {c.label}
          </span>
          <div className="cc-cluster-items">
            {c.items.map((it) => (
              <button
                key={it.id}
                className="cc-cluster-btn"
                title={it.title}
                aria-label={it.title}
                onClick={it.action}
              >
                <span className={`mdi ${it.icon}`} style={{ color: it.color }} />
                {it.badge && <span className="cc-cluster-badge">{it.badge}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

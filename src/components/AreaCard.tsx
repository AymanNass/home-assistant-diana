import { useId, type CSSProperties, type ReactNode } from 'react';

interface AreaCardProps {
  name: string;
  icon: string;
  accent?: string;
  status?: ReactNode;
  /** Stato da notare (es. porta del frigo aperta). */
  alert?: boolean;
  /** Il tocco sull'intestazione apre la pagina dell'area. */
  onOpen?: () => void;
  /** Interruttore o selettore a destra dell'intestazione. */
  control?: ReactNode;
  /** In testa a una pagina: titolo principale (h1). */
  hero?: boolean;
  children?: ReactNode;
}

/** Card di un'area: intestazione con icona colorata, stato e comando; tessere sotto. */
export function AreaCard({ name, icon, accent, status, alert, onOpen, control, hero, children }: AreaCardProps) {
  const id = useId();
  const Heading = hero ? 'h1' : 'h2';
  const style = { '--accent': accent ?? '#8b95a7' } as CSSProperties;
  return (
    <section className={`hm-area ${hero ? 'is-hero' : ''}`} style={style} aria-labelledby={id}>
      <div className="hm-area-head">
        <div className={`hm-area-id ${onOpen ? 'opens' : ''}`}>
          <span className="hm-area-ico" aria-hidden="true"><span className={`mdi ${icon}`} /></span>
          <span className="hm-area-text">
            <Heading className="hm-area-title" id={id}>
              {onOpen ? (
                <button type="button" className="hm-area-open" onClick={onOpen}>
                  {name}
                  <span className="mdi mdi-chevron-right" aria-hidden="true" />
                </button>
              ) : name}
            </Heading>
            {status && <span className={`hm-area-status ${alert ? 'is-alert' : ''}`}>{status}</span>}
          </span>
        </div>
        {control && <div className="hm-area-control">{control}</div>}
      </div>
      {children}
    </section>
  );
}

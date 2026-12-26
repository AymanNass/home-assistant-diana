# Dashboard Casa Diana

Dashboard per la casa di Diana e Lorenzo: una card per ogni area (Ingresso, Taverna, Piano terra, Piano sopra, Giardino, Clima), con tessere quadrate che si illuminano quando una luce è accesa.

## Primo avvio

1. Avvia l'add-on e attiva **Mostra nella barra laterale**.
2. Apri **Casa** dalla barra laterale.
3. Inserisci un **token di accesso a lunga durata** (Profilo → Sicurezza → Token di accesso a lunga durata). Resta salvato su quel dispositivo.

Per usarla su un tablet o un telefono senza passare da Home Assistant, imposta una porta (per esempio 3000) nella scheda **Rete** dell'add-on e apri `http://<indirizzo-di-home-assistant>:3000`.

## Dati

Le modifiche fatte dall'app (layout, impostazioni, lista della spesa) sono salvate in `/data` dell'add-on e restano dopo riavvii e aggiornamenti.

## Crediti

Basata su [Dynamic HA Dashboard](https://github.com/jvenuto80/Dynamic-HA-Dashboard) di Jeff Venuto, modificata per questa casa. Licenza in `LICENSE`.
